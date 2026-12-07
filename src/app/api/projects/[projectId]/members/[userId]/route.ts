import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ projectId: string; userId: string }> };

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId, userId } = await context.params;
    const access = await requireProjectAccess(projectId, user.id, Role.ADMIN);

    if (access.project.ownerId === userId) {
      throw new ApiError(400, "Cannot remove the project owner");
    }

    await prisma.projectMember.deleteMany({
      where: { projectId, userId },
    });

    return NextResponse.json({ removed: true });
  } catch (err) {
    return handleApiError(err);
  }
}
