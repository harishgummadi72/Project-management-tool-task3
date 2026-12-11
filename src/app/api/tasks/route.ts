import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { createNotificationAndEmit, recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent, emitWorkspaceEvent } from "@/lib/realtime";
import { sanitizePlainText } from "@/lib/security";
import { createTaskSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const parsed = createTaskSchema.parse(body);

    const access = await requireProjectAccess(parsed.projectId, user.id, Role.ADMIN);

    const column = await prisma.column.findUnique({
      where: { id: parsed.columnId },
      include: { board: true },
    });
    if (!column || column.board.projectId !== parsed.projectId) {
      throw new ApiError(400, "Invalid column for this project");
    }

    const maxPos = await prisma.task.aggregate({
      where: { columnId: column.id },
      _max: { position: true },
    });
    const position = (maxPos._max.position ?? -1) + 1;
    const isDoneColumn = column.name.toLowerCase() === "done";

    const uniqueAssignees = Array.from(new Set(parsed.assigneeIds ?? []));
    const uniqueLabels = Array.from(new Set(parsed.labelIds ?? []));

    if (uniqueAssignees.length > 0) {
      const projectMembers = await prisma.projectMember.count({
        where: { projectId: parsed.projectId, userId: { in: uniqueAssignees } },
      });
      if (projectMembers !== uniqueAssignees.length) {
        throw new ApiError(400, "Every assignee must belong to this project");
      }
    }
    if (uniqueLabels.length > 0) {
      const projectLabels = await prisma.label.count({
        where: { id: { in: uniqueLabels }, workspaceId: access.project.workspaceId },
      });
      if (projectLabels !== uniqueLabels.length) {
        throw new ApiError(400, "Every label must belong to this workspace");
      }
    }

    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          projectId: parsed.projectId,
          columnId: column.id,
          title: sanitizePlainText(parsed.title),
          description: parsed.description
            ? sanitizePlainText(parsed.description)
            : null,
          status: column.name,
          priority: parsed.priority,
          position,
          creatorId: user.id,
          startDate: parsed.startDate ? new Date(parsed.startDate) : null,
          dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
          completedAt: isDoneColumn ? new Date() : null,
          assignees: {
            create: uniqueAssignees.map((uid) => ({ userId: uid })),
          },
          labels: {
            create: uniqueLabels.map((lid) => ({ labelId: lid })),
          },
        },
        include: {
          creator: { select: { id: true, name: true, image: true } },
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
          projectId: parsed.projectId,
          taskId: created.id,
          actorId: user.id,
          action: "TASK_CREATED",
          entityType: "TASK",
          entityId: created.id,
          metadata: { title: created.title, column: column.name },
        },
        tx
      );

      return created;
    });

    for (const assigneeId of uniqueAssignees) {
      await createNotificationAndEmit({
        userId: assigneeId,
        actorId: user.id,
        workspaceId: access.project.workspaceId,
        projectId: parsed.projectId,
        taskId: task.id,
        type: "TASK_ASSIGNED",
        title: `Assigned: ${task.title}`,
        message: `${user.name} assigned you to "${task.title}" in ${access.project.name}`,
        link: `/projects/${parsed.projectId}?task=${task.id}`,
      });
    }

    emitProjectEvent(parsed.projectId, "task:created", task);
    emitWorkspaceEvent(access.project.workspaceId, "task:created", {
      projectId: parsed.projectId,
      taskId: task.id,
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
