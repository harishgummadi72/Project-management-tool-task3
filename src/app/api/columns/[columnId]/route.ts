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
import { updateColumnSchema } from "@/lib/validations";

type Params = { params: Promise<{ columnId: string }> };

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { columnId } = await context.params;
    const body = await request.json();
    const parsed = updateColumnSchema.parse(body);

    const existing = await prisma.column.findUnique({
      where: { id: columnId },
      include: { board: true },
    });
    if (!existing) {
      throw new ApiError(404, "Column not found");
    }

    await requireProjectAccess(existing.board.projectId, user.id, Role.MEMBER);

    const updated = await prisma.$transaction(async (tx) => {
      const col = await tx.column.update({
        where: { id: columnId },
        data: {
          ...(parsed.name !== undefined ? { name: sanitizePlainText(parsed.name) } : {}),
          ...(parsed.color !== undefined ? { color: parsed.color } : {}),
          ...(parsed.position !== undefined ? { position: parsed.position } : {}),
        },
      });

      if (parsed.name !== undefined) {
        await tx.task.updateMany({
          where: { columnId },
          data: { status: col.name },
        });
      }

      return col;
    });

    emitProjectEvent(existing.board.projectId, "column:updated", {
      action: "updated",
      column: updated,
    });

    return NextResponse.json({ column: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { columnId } = await context.params;

    const existing = await prisma.column.findUnique({
      where: { id: columnId },
      include: {
        board: {
          include: { columns: { orderBy: { position: "asc" } } },
        },
      },
    });
    if (!existing) {
      throw new ApiError(404, "Column not found");
    }

    await requireProjectAccess(existing.board.projectId, user.id, Role.ADMIN);

    const remaining = existing.board.columns.filter((c) => c.id !== columnId);
    if (remaining.length === 0) {
      throw new ApiError(400, "A board must have at least one column");
    }

    const fallbackColumn = remaining[0];

    await prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: { columnId },
        data: {
          columnId: fallbackColumn.id,
          status: fallbackColumn.name,
        },
      });

      await tx.column.delete({ where: { id: columnId } });

      for (let i = 0; i < remaining.length; i++) {
        await tx.column.update({
          where: { id: remaining[i].id },
          data: { position: i },
        });
      }
    });

    emitProjectEvent(existing.board.projectId, "column:updated", {
      action: "deleted",
      columnId,
    });

    return NextResponse.json({ deleted: true, fallbackColumnId: fallbackColumn.id });
  } catch (err) {
    return handleApiError(err);
  }
}
