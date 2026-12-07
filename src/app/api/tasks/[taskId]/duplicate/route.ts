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

type Params = { params: Promise<{ taskId: string }> };

export async function POST(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;

    const source = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
        labels: true,
        checklists: { include: { items: { orderBy: { position: "asc" } } } },
      },
    });
    if (!source) {
      throw new ApiError(404, "Task not found");
    }

    const access = await requireProjectAccess(source.projectId, user.id, Role.MEMBER);

    const maxPos = await prisma.task.aggregate({
      where: { columnId: source.columnId },
      _max: { position: true },
    });

    const duplicate = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          projectId: source.projectId,
          columnId: source.columnId,
          title: `${source.title} (Copy)`,
          description: source.description,
          status: source.status,
          priority: source.priority,
          position: (maxPos._max.position ?? 0) + 1,
          creatorId: user.id,
          startDate: source.startDate,
          dueDate: source.dueDate,
          assignees: {
            create: source.assignees.map((a) => ({ userId: a.userId })),
          },
          labels: {
            create: source.labels.map((l) => ({ labelId: l.labelId })),
          },
          checklists: {
            create: source.checklists.map((cl) => ({
              title: cl.title,
              position: cl.position,
              items: {
                create: cl.items.map((it) => ({
                  title: it.title,
                  isCompleted: false,
                  position: it.position,
                })),
              },
            })),
          },
        },
        include: {
          assignees: {
            include: {
              user: { select: { id: true, name: true, email: true, image: true } },
            },
          },
          labels: { include: { label: true } },
          checklists: { include: { items: true } },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      await recordActivity(
        {
          workspaceId: access.project.workspaceId,
          projectId: source.projectId,
          taskId: created.id,
          actorId: user.id,
          action: "TASK_DUPLICATED",
          entityType: "TASK",
          entityId: created.id,
          metadata: { sourceTaskId: source.id, title: created.title },
        },
        tx
      );

      return created;
    });

    emitProjectEvent(source.projectId, "task:created", duplicate);

    return NextResponse.json({ task: duplicate }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
