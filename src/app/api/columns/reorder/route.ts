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

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const { boardId, columnIds } = (await request.json()) as {
      boardId?: string;
      columnIds?: string[];
    };

    if (!boardId || !Array.isArray(columnIds) || columnIds.length === 0) {
      throw new ApiError(400, "boardId and columnIds array are required");
    }

    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      throw new ApiError(404, "Board not found");
    }

    await requireProjectAccess(board.projectId, user.id, Role.MEMBER);

    await prisma.$transaction(
      columnIds.map((id, idx) =>
        prisma.column.updateMany({
          where: { id, boardId },
          data: { position: idx },
        })
      )
    );

    emitProjectEvent(board.projectId, "column:updated", {
      action: "reordered",
      columnIds,
    });

    return NextResponse.json({ reordered: true });
  } catch (err) {
    return handleApiError(err);
  }
}
