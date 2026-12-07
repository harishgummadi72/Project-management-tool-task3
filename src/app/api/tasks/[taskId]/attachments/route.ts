import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  getClientIp,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { emitProjectEvent } from "@/lib/realtime";
import { detectAllowedFileType, sanitizePlainText } from "@/lib/security";
import { MAX_ATTACHMENT_BYTES, storeAttachmentFile } from "@/lib/storage";

type Params = { params: Promise<{ taskId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;

    const rl = checkRateLimit(`upload:${user.id}:${getClientIp(request)}`, 30, 10 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(429, "Upload rate limit exceeded");
    }

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    const access = await requireProjectAccess(task.projectId, user.id, Role.MEMBER);

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ApiError(400, "Attachment file is required");
    }

    if (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES) {
      throw new ApiError(
        400,
        "File size must be between 1 byte and 10 MB"
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detected = detectAllowedFileType(buffer, file.name);
    if (!detected) {
      throw new ApiError(
        400,
        "Unsupported or unsafe file type. Allowed: PNG, JPEG, GIF, WEBP, PDF, DOCX, XLSX, PPTX, ZIP, TXT, CSV, MD, JSON."
      );
    }

    const stored = await storeAttachmentFile(
      buffer,
      detected.extension,
      detected.mimeType
    );

    const safeOriginalName = sanitizePlainText(file.name).slice(0, 180) || stored.filename;

    const attachment = await prisma.$transaction(async (tx) => {
      const created = await tx.attachment.create({
        data: {
          taskId,
          uploaderId: user.id,
          filename: stored.filename,
          originalName: safeOriginalName,
          mimeType: detected.mimeType,
          size: buffer.length,
          storageKey: stored.storageKey,
          storageProvider: stored.storageProvider,
          url: "", // Updated immediately with attachment ID route
        },
      });

      const updated = await tx.attachment.update({
        where: { id: created.id },
        data: { url: `/api/attachments/${created.id}/download` },
        include: {
          uploader: { select: { id: true, name: true, image: true } },
        },
      });

      await recordActivity(
        {
          workspaceId: access.project.workspaceId,
          projectId: task.projectId,
          taskId,
          actorId: user.id,
          action: "ATTACHMENT_UPLOADED",
          entityType: "ATTACHMENT",
          entityId: updated.id,
          metadata: { filename: safeOriginalName },
        },
        tx
      );

      return updated;
    });

    emitProjectEvent(task.projectId, "task:updated", { id: taskId });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
