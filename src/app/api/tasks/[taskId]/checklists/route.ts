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
import { checklistItemSchema } from "@/lib/validations";

type Params = { params: Promise<{ taskId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { taskId } = await context.params;
    const body = await request.json();
    const parsed = checklistItemSchema.parse(body);

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { checklists: { orderBy: { position: "asc" } } },
    });
    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    await requireProjectAccess(task.projectId, user.id, Role.MEMBER);

    let checklistId = task.checklists[0]?.id;
    if (!checklistId) {
      const cl = await prisma.checklist.create({
        data: { taskId, title: "Checklist", position: 0 },
      });
      checklistId = cl.id;
    }

    const maxPos = await prisma.checklistItem.aggregate({
      where: { checklistId },
      _max: { position: true },
    });

    const item = await prisma.checklistItem.create({
      data: {
        checklistId,
        title: sanitizePlainText(parsed.title),
        isCompleted: parsed.isCompleted ?? false,
        position: (maxPos._max.position ?? -1) + 1,
      },
    });

    emitProjectEvent(task.projectId, "task:updated", { id: taskId });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
