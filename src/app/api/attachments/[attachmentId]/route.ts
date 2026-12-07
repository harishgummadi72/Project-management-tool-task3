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
import { deleteAttachmentFile } from "@/lib/storage";

type Params = { params: Promise<{ attachmentId: string }> };

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { attachmentId } = await context.params;

    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { task: true },
    });
    if (!attachment) {
      throw new ApiError(404, "Attachment not found");
    }

    const access = await requireProjectAccess(
      attachment.task.projectId,
      user.id,
      Role.MEMBER
    );
    const isAdmin =
      access.role === Role.OWNER || access.role === Role.ADMIN;

    if (attachment.uploaderId !== user.id && !isAdmin) {
      throw new ApiError(403, "You can only delete your own attachments");
    }

    await prisma.attachment.delete({ where: { id: attachmentId } });
    await deleteAttachmentFile(
      attachment.storageKey,
      attachment.storageProvider
    );

    emitProjectEvent(attachment.task.projectId, "task:updated", {
      id: attachment.taskId,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
