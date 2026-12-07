import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const access = await requireProjectAccess(projectId, user.id, Role.MEMBER);

    const { name, color } = (await request.json()) as {
      name?: string;
      color?: string;
    };

    if (!name || !name.trim()) {
      throw new ApiError(400, "Label name is required");
    }

    const label = await prisma.label.create({
      data: {
        workspaceId: access.project.workspaceId,
        projectId,
        name: sanitizePlainText(name).slice(0, 32),
        color: /^#[0-9a-fA-F]{6}$/.test(color || "") ? color! : "#6366f1",
      },
    });

    return NextResponse.json({ label }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
