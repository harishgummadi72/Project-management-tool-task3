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
import { sanitizePlainText } from "@/lib/security";

type Params = { params: Promise<{ itemId: string }> };

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { itemId } = await context.params;
    const { isCompleted, title } = (await request.json()) as {
      isCompleted?: boolean;
      title?: string;
    };

    const existing = await prisma.checklistItem.findUnique({
      where: { id: itemId },
      include: { checklist: { include: { task: true } } },
    });
    if (!existing) {
      throw new ApiError(404, "Checklist item not found");
    }

    await requireProjectAccess(
      existing.checklist.task.projectId,
      user.id,
      Role.MEMBER
    );

    const updated = await prisma.checklistItem.update({
      where: { id: itemId },
      data: {
        ...(isCompleted !== undefined ? { isCompleted } : {}),
        ...(title !== undefined ? { title: sanitizePlainText(title) } : {}),
      },
    });

    emitProjectEvent(existing.checklist.task.projectId, "task:updated", {
      id: existing.checklist.taskId,
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { itemId } = await context.params;

    const existing = await prisma.checklistItem.findUnique({
      where: { id: itemId },
      include: { checklist: { include: { task: true } } },
    });
    if (!existing) {
      throw new ApiError(404, "Checklist item not found");
    }

    await requireProjectAccess(
      existing.checklist.task.projectId,
      user.id,
      Role.MEMBER
    );

    await prisma.checklistItem.delete({ where: { id: itemId } });
    emitProjectEvent(existing.checklist.task.projectId, "task:updated", {
      id: existing.checklist.taskId,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
