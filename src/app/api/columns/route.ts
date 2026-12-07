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
import { createColumnSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const parsed = createColumnSchema.parse(body);

    const board = await prisma.board.findUnique({
      where: { id: parsed.boardId },
      include: { columns: { orderBy: { position: "asc" } } },
    });
    if (!board) {
      throw new ApiError(404, "Board not found");
    }

    await requireProjectAccess(board.projectId, user.id, Role.MEMBER);

    const nextPosition =
      board.columns.length > 0
        ? Math.max(...board.columns.map((c) => c.position)) + 1
        : 0;

    const column = await prisma.column.create({
      data: {
        boardId: board.id,
        name: sanitizePlainText(parsed.name),
        color: parsed.color ?? "#6366f1",
        position: nextPosition,
      },
    });

    emitProjectEvent(board.projectId, "column:updated", {
      action: "created",
      column,
    });

    return NextResponse.json({ column }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
