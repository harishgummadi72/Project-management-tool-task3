import { NextResponse } from "next/server";
import { ApiError, handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ notificationId: string }> };

export async function PATCH(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { notificationId } = await context.params;

    const existing = await prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!existing || existing.userId !== user.id) {
      throw new ApiError(404, "Notification not found");
    }

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({ notification: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
