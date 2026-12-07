import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { moveTaskSchema } from "@/lib/validations";

type Params = { params: Promise<{ taskId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;
    const body = await request.json();
    const parsed = moveTaskSchema.parse(body);

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    const access = await requireProjectAccess(task.projectId, user.id, Role.MEMBER);

    const targetColumn = await prisma.column.findUnique({
      where: { id: parsed.columnId },
      include: { board: true },
    });

    if (!targetColumn || targetColumn.board.projectId !== task.projectId) {
      throw new ApiError(400, "Invalid destination column");
    }

    const sourceColumnId = task.columnId;
    const isDone = targetColumn.name.toLowerCase() === "done";

    const updatedTask = await prisma.$transaction(async (tx) => {
      // Reorder destination column tasks
      const destTasks = await tx.task.findMany({
        where: {
          columnId: targetColumn.id,
          id: { not: taskId },
        },
        orderBy: { position: "asc" },
        select: { id: true },
      });

      const clampedPos = Math.max(0, Math.min(parsed.position, destTasks.length));
      const newOrder = [...destTasks.map((t) => t.id)];
      newOrder.splice(clampedPos, 0, taskId);

      const moved = await tx.task.update({
        where: { id: taskId },
        data: {
          columnId: targetColumn.id,
          status: targetColumn.name,
          position: clampedPos,
          completedAt: isDone ? task.completedAt ?? new Date() : null,
        },
        include: {
          assignees: {
            include: {
              user: { select: { id: true, name: true, email: true, image: true } },
            },
          },
          labels: { include: { label: true } },
          checklists: { include: { items: { orderBy: { position: "asc" } } } },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      for (let i = 0; i < newOrder.length; i++) {
        if (newOrder[i] !== taskId) {
          await tx.task.update({
            where: { id: newOrder[i] },
            data: { position: i },
          });
        }
      }

      if (sourceColumnId && sourceColumnId !== targetColumn.id) {
        const sourceTasks = await tx.task.findMany({
          where: { columnId: sourceColumnId },
          orderBy: { position: "asc" },
          select: { id: true },
        });
        for (let i = 0; i < sourceTasks.length; i++) {
          await tx.task.update({
            where: { id: sourceTasks[i].id },
            data: { position: i },
          });
        }
      }

      await recordActivity(
        {
          workspaceId: access.project.workspaceId,
          projectId: task.projectId,
          taskId: task.id,
          actorId: user.id,
          action: "TASK_MOVED",
          entityType: "TASK",
          entityId: task.id,
          metadata: {
            title: task.title,
            toColumn: targetColumn.name,
          },
        },
        tx
      );

      return moved;
    });

    emitProjectEvent(task.projectId, "task:moved", {
      task: updatedTask,
      fromColumnId: sourceColumnId,
      toColumnId: targetColumn.id,
      position: updatedTask.position,
    });

    return NextResponse.json({ task: updatedTask });
  } catch (err) {
    return handleApiError(err);
  }
}
