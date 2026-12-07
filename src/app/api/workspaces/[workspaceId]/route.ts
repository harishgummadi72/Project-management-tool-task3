import { NextResponse } from "next/server";
import { InvitationStatus, Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireWorkspaceAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";
import { updateWorkspaceSchema } from "@/lib/validations";

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId } = await context.params;
    const membership = await requireWorkspaceAccess(workspaceId, user.id, Role.VIEWER);

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        owner: { select: { id: true, name: true, email: true, image: true } },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                jobTitle: true,
              },
            },
          },
          orderBy: { joinedAt: "asc" },
        },
        invitations: {
          where: { status: InvitationStatus.PENDING },
          include: {
            invitedBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { projects: true, members: true } },
      },
    });

    if (!workspace) {
      throw new ApiError(404, "Workspace not found");
    }

    return NextResponse.json({
      workspace: {
        ...workspace,
        role: membership.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, user.id, Role.ADMIN);

    const body = await request.json();
    const parsed = updateWorkspaceSchema.parse(body);

    const updated = await prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        ...(parsed.name !== undefined ? { name: sanitizePlainText(parsed.name) } : {}),
        ...(parsed.description !== undefined
          ? {
              description: parsed.description
                ? sanitizePlainText(parsed.description)
                : null,
            }
          : {}),
        ...(parsed.isArchived !== undefined ? { isArchived: parsed.isArchived } : {}),
      },
    });

    await recordActivity({
      workspaceId,
      actorId: user.id,
      action: parsed.isArchived !== undefined
        ? parsed.isArchived
          ? "WORKSPACE_ARCHIVED"
          : "WORKSPACE_RESTORED"
        : "WORKSPACE_UPDATED",
      entityType: "WORKSPACE",
      entityId: workspaceId,
      metadata: { name: updated.name },
    });

    return NextResponse.json({ workspace: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, user.id, Role.OWNER);

    await prisma.workspace.delete({ where: { id: workspaceId } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
