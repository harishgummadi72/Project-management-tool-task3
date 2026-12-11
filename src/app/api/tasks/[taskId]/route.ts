import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { createNotificationAndEmit, recordActivity } from "@/lib/activity";
import {
  ApiError,
  canEditTask,
  hasRequiredRole,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { sanitizePlainText } from "@/lib/security";
import { updateTaskSchema } from "@/lib/validations";

type Params = { params: Promise<{ taskId: string }> };

export async function GET(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            key: true,
            workspaceId: true,
            labels: true,
            members: {
              include: {
                user: {
                  select: { id: true, name: true, email: true, image: true },
                },
              },
            },
            boards: {
              include: {
                columns: { orderBy: { position: "asc" } },
              },
            },
          },
        },
        column: true,
        creator: { select: { id: true, name: true, email: true, image: true } },
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, image: true } },
          },
        },
        labels: { include: { label: true } },
        checklists: {
          include: {
            items: { orderBy: { position: "asc" } },
          },
          orderBy: { position: "asc" },
        },
        comments: {
          include: {
            author: { select: { id: true, name: true, email: true, image: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        attachments: {
          include: {
            uploader: { select: { id: true, name: true, image: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          include: {
            actor: { select: { id: true, name: true, image: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 25,
        },
      },
    });

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    await requireProjectAccess(task.projectId, user.id, Role.VIEWER);

    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;
    const body = await request.json();
    const parsed = updateTaskSchema.parse(body);

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
        column: true,
      },
    });

    if (!existing) {
      throw new ApiError(404, "Task not found");
    }

    const access = await requireProjectAccess(existing.projectId, user.id, Role.MEMBER);

    const isAssignee = existing.assignees.some((assignee) => assignee.userId === user.id);
    if (!canEditTask(access.role, isAssignee, Object.keys(body))) {
      if (!isAssignee) {
        throw new ApiError(403, "Only assigned employees can update this task");
      }
      throw new ApiError(403, "Employees can only update their task status");
    }
    if (!hasRequiredRole(access.role, Role.ADMIN)) {
      if (parsed.status && !["To Do", "In Progress", "Under Review", "Changes Requested", "Done", "Completed"].includes(parsed.status)) {
        throw new ApiError(400, "This task status is not available to employees");
      }
    }

    let nextStatus = parsed.status;
    let nextCompletedAt =
      parsed.completedAt !== undefined
        ? parsed.completedAt
          ? new Date(parsed.completedAt)
          : null
        : undefined;

    if (parsed.columnId && parsed.columnId !== existing.columnId) {
      const targetCol = await prisma.column.findUnique({
        where: { id: parsed.columnId },
        include: { board: true },
      });
      if (!targetCol || targetCol.board.projectId !== existing.projectId) {
        throw new ApiError(400, "Target column does not belong to this project");
      }
      nextStatus = targetCol.name;
      if (targetCol.name.toLowerCase() === "done" && !existing.completedAt) {
        nextCompletedAt = new Date();
      } else if (targetCol.name.toLowerCase() !== "done" && existing.completedAt) {
        nextCompletedAt = null;
      }
    } else if (nextStatus) {
      if (nextStatus.toLowerCase() === "done" && !existing.completedAt) {
        nextCompletedAt = new Date();
      } else if (nextStatus.toLowerCase() !== "done" && existing.completedAt) {
        nextCompletedAt = null;
      }
    }

    const previousAssigneeIds = new Set(existing.assignees.map((a) => a.userId));
    const nextAssigneeIds = parsed.assigneeIds
      ? Array.from(new Set(parsed.assigneeIds))
      : null;

    const updated = await prisma.$transaction(async (tx) => {
      if (nextAssigneeIds !== null) {
        await tx.taskAssignee.deleteMany({ where: { taskId } });
        if (nextAssigneeIds.length > 0) {
          await tx.taskAssignee.createMany({
            data: nextAssigneeIds.map((uid) => ({ taskId, userId: uid })),
          });
        }
      }

      if (parsed.labelIds !== undefined) {
        const uniqueLabels = Array.from(new Set(parsed.labelIds));
        await tx.taskLabel.deleteMany({ where: { taskId } });
        if (uniqueLabels.length > 0) {
          await tx.taskLabel.createMany({
            data: uniqueLabels.map((lid) => ({ taskId, labelId: lid })),
          });
        }
      }

      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          ...(parsed.title !== undefined ? { title: sanitizePlainText(parsed.title) } : {}),
          ...(parsed.description !== undefined
            ? {
                description: parsed.description
                  ? sanitizePlainText(parsed.description)
                  : null,
              }
            : {}),
          ...(parsed.priority !== undefined ? { priority: parsed.priority } : {}),
          ...(parsed.columnId !== undefined ? { columnId: parsed.columnId } : {}),
          ...(nextStatus !== undefined ? { status: nextStatus } : {}),
          ...(parsed.startDate !== undefined
            ? { startDate: parsed.startDate ? new Date(parsed.startDate) : null }
            : {}),
          ...(parsed.dueDate !== undefined
            ? { dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null }
            : {}),
          ...(nextCompletedAt !== undefined ? { completedAt: nextCompletedAt } : {}),
        },
        include: {
          creator: { select: { id: true, name: true, image: true } },
          assignees: {
            include: {
              user: { select: { id: true, name: true, email: true, image: true } },
            },
          },
          labels: { include: { label: true } },
          checklists: {
            include: { items: { orderBy: { position: "asc" } } },
          },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      await recordActivity(
        {
          workspaceId: access.project.workspaceId,
          projectId: existing.projectId,
          taskId,
          actorId: user.id,
          action: "TASK_UPDATED",
          entityType: "TASK",
          entityId: taskId,
          metadata: { title: task.title, status: task.status },
        },
        tx
      );

      return task;
    });

    if (nextAssigneeIds) {
      for (const uid of nextAssigneeIds) {
        if (!previousAssigneeIds.has(uid)) {
          await createNotificationAndEmit({
            userId: uid,
            actorId: user.id,
            workspaceId: access.project.workspaceId,
            projectId: existing.projectId,
            taskId,
            type: "TASK_ASSIGNED",
            title: `Assigned: ${updated.title}`,
            message: `${user.name} assigned you to "${updated.title}"`,
            link: `/projects/${existing.projectId}?task=${taskId}`,
          });
        }
      }
    }

    emitProjectEvent(existing.projectId, "task:updated", updated);

    return NextResponse.json({ task: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;

    const existing = await prisma.task.findUnique({ where: { id: taskId } });
    if (!existing) {
      throw new ApiError(404, "Task not found");
    }

    const access = await requireProjectAccess(existing.projectId, user.id, Role.ADMIN);

    await prisma.$transaction(async (tx) => {
      await recordActivity(
        {
          workspaceId: access.project.workspaceId,
          projectId: existing.projectId,
          actorId: user.id,
          action: "TASK_DELETED",
          entityType: "TASK",
          entityId: taskId,
          metadata: { title: existing.title },
        },
        tx
      );
      await tx.task.delete({ where: { id: taskId } });
    });

    emitProjectEvent(existing.projectId, "task:deleted", {
      taskId,
      projectId: existing.projectId,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
