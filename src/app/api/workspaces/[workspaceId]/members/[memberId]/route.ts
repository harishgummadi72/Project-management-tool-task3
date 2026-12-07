import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireWorkspaceAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { updateMemberRoleSchema } from "@/lib/validations";

type Params = { params: Promise<{ workspaceId: string; memberId: string }> };

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId, memberId } = await context.params;
    const access = await requireWorkspaceAccess(workspaceId, user.id, Role.ADMIN);

    const body = await request.json();
    const parsed = updateMemberRoleSchema.parse(body);

    const target = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!target || target.workspaceId !== workspaceId) {
      throw new ApiError(404, "Workspace member not found");
    }

    if (
      (target.role === Role.OWNER || parsed.role === Role.OWNER) &&
      access.role !== Role.OWNER
    ) {
      throw new ApiError(403, "Only an Owner can assign or change Owner roles");
    }

    if (target.role === Role.OWNER && parsed.role !== Role.OWNER) {
      const ownerCount = await prisma.workspaceMember.count({
        where: { workspaceId, role: Role.OWNER },
      });
      if (ownerCount <= 1) {
        throw new ApiError(400, "Workspace must retain at least one Owner");
      }
    }

    const updated = await prisma.workspaceMember.update({
      where: { id: memberId },
      data: { role: parsed.role },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true, jobTitle: true },
        },
      },
    });

    await recordActivity({
      workspaceId,
      actorId: user.id,
      action: "MEMBER_ROLE_UPDATED",
      entityType: "WORKSPACE_MEMBER",
      entityId: memberId,
      metadata: { targetName: target.user.name, role: parsed.role },
    });

    return NextResponse.json({ member: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId, memberId } = await context.params;
    const access = await requireWorkspaceAccess(workspaceId, user.id, Role.VIEWER);

    const target = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
      include: { user: { select: { id: true, name: true } } },
    });

    if (!target || target.workspaceId !== workspaceId) {
      throw new ApiError(404, "Workspace member not found");
    }

    const isSelf = target.userId === user.id;
    const canManage = access.role === Role.OWNER || access.role === Role.ADMIN;

    if (!isSelf && !canManage) {
      throw new ApiError(403, "Insufficient permissions to remove member");
    }

    if (target.role === Role.OWNER) {
      const ownerCount = await prisma.workspaceMember.count({
        where: { workspaceId, role: Role.OWNER },
      });
      if (ownerCount <= 1) {
        throw new ApiError(400, "Cannot remove the sole workspace Owner");
      }
      if (access.role !== Role.OWNER) {
        throw new ApiError(403, "Only an Owner can remove another Owner");
      }
    }

    await prisma.$transaction([
      prisma.projectMember.deleteMany({
        where: {
          userId: target.userId,
          project: { workspaceId },
        },
      }),
      prisma.workspaceMember.delete({ where: { id: memberId } }),
    ]);

    await recordActivity({
      workspaceId,
      actorId: user.id,
      action: "MEMBER_REMOVED",
      entityType: "WORKSPACE_MEMBER",
      entityId: memberId,
      metadata: { targetName: target.user.name },
    });

    return NextResponse.json({ removed: true });
  } catch (err) {
    return handleApiError(err);
  }
}
