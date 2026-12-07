import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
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

type Params = { params: Promise<{ commentId: string }> };

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { commentId } = await context.params;
    const body = await request.json();
    const parsed = commentSchema.parse(body);

    const existing = await prisma.comment.findUnique({
      where: { id: commentId },
      include: { task: true },
    });
    if (!existing) {
      throw new ApiError(404, "Comment not found");
    }

    await requireProjectAccess(existing.task.projectId, user.id, Role.MEMBER);

    if (existing.authorId !== user.id) {
      throw new ApiError(403, "You can only edit your own comments");
    }

    const cleanContent = sanitizeUserContent(parsed.content);
    if (!cleanContent) {
      throw new ApiError(400, "Comment cannot be empty");
    }

    const updated = await prisma.comment.update({
      where: { id: commentId },
      data: {
        content: cleanContent,
        isEdited: true,
        editedAt: new Date(),
      },
      include: {
        author: { select: { id: true, name: true, email: true, image: true } },
      },
    });

    emitProjectEvent(existing.task.projectId, "comment:updated", {
      taskId: existing.taskId,
      comment: updated,
    });

    return NextResponse.json({ comment: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { commentId } = await context.params;

    const existing = await prisma.comment.findUnique({
      where: { id: commentId },
      include: { task: true },
    });
    if (!existing) {
      throw new ApiError(404, "Comment not found");
    }

    const access = await requireProjectAccess(
      existing.task.projectId,
      user.id,
      Role.MEMBER
    );

    const isAdmin =
      access.role === Role.OWNER || access.role === Role.ADMIN;

    if (existing.authorId !== user.id && !isAdmin) {
      throw new ApiError(403, "You can only delete your own comments");
    }

    await prisma.comment.delete({ where: { id: commentId } });

    emitProjectEvent(existing.task.projectId, "comment:deleted", {
      taskId: existing.taskId,
      commentId,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
