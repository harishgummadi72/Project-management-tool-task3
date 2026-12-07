import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { createNotificationAndEmit, recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const access = await requireProjectAccess(projectId, user.id, Role.ADMIN);

    const { userId, role } = (await request.json()) as {
      userId?: string;
      role?: Role;
    };
    if (!userId) {
      throw new ApiError(400, "userId is required");
    }

    const wsMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: access.project.workspaceId,
          userId,
        },
      },
      include: { user: { select: { id: true, name: true, email: true, image: true } } },
    });

    if (!wsMember) {
      throw new ApiError(400, "User must be a workspace member first");
    }

    const member = await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      update: { role: role ?? Role.MEMBER },
      create: { projectId, userId, role: role ?? Role.MEMBER },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
      },
    });

    await createNotificationAndEmit({
      userId,
      actorId: user.id,
      workspaceId: access.project.workspaceId,
      projectId,
      type: "PROJECT_MEMBER_ADDED",
      title: `Added to ${access.project.name}`,
      message: `${user.name} added you to project ${access.project.name}`,
      link: `/projects/${projectId}`,
    });

    await recordActivity({
      workspaceId: access.project.workspaceId,
      projectId,
      actorId: user.id,
      action: "PROJECT_MEMBER_ADDED",
      entityType: "PROJECT_MEMBER",
      entityId: member.id,
      metadata: { memberName: wsMember.user.name },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
