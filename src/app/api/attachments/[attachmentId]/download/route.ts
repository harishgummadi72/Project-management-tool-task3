import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { readAttachmentFile } from "@/lib/storage";

type Params = { params: Promise<{ attachmentId: string }> };

export async function GET(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { attachmentId } = await context.params;
    const url = new URL(request.url);
    const inline = url.searchParams.get("inline") === "true";

    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { task: true },
    });

    if (!attachment) {
      throw new ApiError(404, "Attachment not found");
    }

    await requireProjectAccess(attachment.task.projectId, user.id, Role.VIEWER);

    const fileBuffer = await readAttachmentFile(
      attachment.storageKey,
      attachment.storageProvider
    );

    const safeFilename = attachment.originalName.replace(/["\r\n\\]/g, "_");
    const isPreviewable =
      inline &&
      (attachment.mimeType.startsWith("image/") ||
        attachment.mimeType === "application/pdf");

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Length": String(fileBuffer.length),
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `${isPreviewable ? "inline" : "attachment"}; filename="${safeFilename}"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
