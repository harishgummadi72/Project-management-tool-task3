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
import { emitProjectEvent } from "@/lib/realtime";
import { sanitizeUserContent } from "@/lib/security";
import { commentSchema } from "@/lib/validations";

type Params = { params: Promise<{ taskId: string }> };

export async function GET(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new ApiError(404, "Task not found");

    await requireProjectAccess(task.projectId, user.id, Role.VIEWER);

    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: {
        author: { select: { id: true, name: true, email: true, image: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ comments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;
    const body = await request.json();
    const parsed = commentSchema.parse(body);

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
        project: {
          include: {
            workspace: {
              include: {
                members: {
                  include: {
                    user: { select: { id: true, name: true, email: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    await requireProjectAccess(task.projectId, user.id, Role.MEMBER);

    const cleanContent = sanitizeUserContent(parsed.content);
    if (!cleanContent) {
      throw new ApiError(400, "Comment cannot be empty");
    }

    // Resolve @mentions against workspace members
    const lowerContent = cleanContent.toLowerCase();
    const mentionedUserIds = new Set<string>();
    for (const m of task.project.workspace.members) {
      const fullName = m.user.name.toLowerCase();
      const firstName = fullName.split(/\s+/)[0];
      if (
        lowerContent.includes(`@${fullName}`) ||
        (firstName && lowerContent.includes(`@${firstName}`))
      ) {
        mentionedUserIds.add(m.user.id);
      }
    }

    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: {
          taskId,
          authorId: user.id,
          content: cleanContent,
          mentions: Array.from(mentionedUserIds),
        },
        include: {
          author: { select: { id: true, name: true, email: true, image: true } },
        },
      });

      await recordActivity(
        {
          workspaceId: task.project.workspaceId,
          projectId: task.projectId,
          taskId,
          actorId: user.id,
          action: "COMMENT_ADDED",
          entityType: "COMMENT",
          entityId: created.id,
          metadata: { taskTitle: task.title },
        },
        tx
      );

      return created;
    });

    // Notify mentioned users
    const notified = new Set<string>();
    for (const uid of mentionedUserIds) {
      notified.add(uid);
      await createNotificationAndEmit({
        userId: uid,
        actorId: user.id,
        workspaceId: task.project.workspaceId,
        projectId: task.projectId,
        taskId,
        type: "COMMENT_MENTION",
        title: `${user.name} mentioned you`,
        message: `${user.name} mentioned you in "${task.title}"`,
        link: `/projects/${task.projectId}?task=${taskId}`,
      });
    }

    // Notify task creator & assignees
    const participants = new Set<string>([
      task.creatorId,
      ...task.assignees.map((a) => a.userId),
    ]);
    for (const uid of participants) {
      if (!notified.has(uid)) {
        await createNotificationAndEmit({
          userId: uid,
          actorId: user.id,
          workspaceId: task.project.workspaceId,
          projectId: task.projectId,
          taskId,
          type: "COMMENT_ADDED",
          title: `New comment on ${task.title}`,
          message: `${user.name} commented on "${task.title}"`,
          link: `/projects/${task.projectId}?task=${taskId}`,
        });
      }
    }

    emitProjectEvent(task.projectId, "comment:created", {
      taskId,
      comment,
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
