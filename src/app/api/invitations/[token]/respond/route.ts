import { NextResponse } from "next/server";
import { InvitationStatus } from "@prisma/client";
import { createNotificationAndEmit, recordActivity } from "@/lib/activity";
import { ApiError, handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitWorkspaceEvent } from "@/lib/realtime";
import { hashToken } from "@/lib/security";

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { token } = await context.params;
    const { action } = (await request.json()) as { action?: "accept" | "reject" };

    if (action !== "accept" && action !== "reject") {
      throw new ApiError(400, "Action must be 'accept' or 'reject'");
    }

    const tokenHash = hashToken(token);
    const invitation = await prisma.invitation.findUnique({
      where: { tokenHash },
      include: {
        workspace: { select: { id: true, name: true } },
      },
    });

    if (!invitation) {
      throw new ApiError(404, "Invitation not found");
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new ApiError(400, `Invitation has already been ${invitation.status.toLowerCase()}`);
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.EXPIRED },
      });
      throw new ApiError(410, "This invitation has expired");
    }

    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ApiError(
        403,
        `This invitation was sent to ${invitation.email}. Please sign in with that account.`
      );
    }

    if (action === "reject") {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.REJECTED },
      });
      return NextResponse.json({ status: "REJECTED" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.ACCEPTED },
      });

      await tx.workspaceMember.upsert({
        where: {
          workspaceId_userId: {
            workspaceId: invitation.workspaceId,
            userId: user.id,
          },
        },
        update: { role: invitation.role },
        create: {
          workspaceId: invitation.workspaceId,
          userId: user.id,
          role: invitation.role,
        },
      });

      if (invitation.projectId) {
        await tx.projectMember.upsert({
          where: {
            projectId_userId: {
              projectId: invitation.projectId,
              userId: user.id,
            },
          },
          update: { role: invitation.role },
          create: {
            projectId: invitation.projectId,
            userId: user.id,
            role: invitation.role,
          },
        });
      }

      await recordActivity(
        {
          workspaceId: invitation.workspaceId,
          projectId: invitation.projectId,
          actorId: user.id,
          action: "MEMBER_JOINED",
          entityType: "WORKSPACE_MEMBER",
          entityId: user.id,
          metadata: { name: user.name, role: invitation.role },
        },
        tx
      );
    });

    await createNotificationAndEmit({
      userId: invitation.invitedById,
      actorId: user.id,
      workspaceId: invitation.workspaceId,
      type: "MEMBER_JOINED",
      title: `${user.name} joined ${invitation.workspace.name}`,
      message: `${user.name} accepted your invitation to ${invitation.workspace.name}`,
      link: `/workspaces/${invitation.workspaceId}`,
    });

    emitWorkspaceEvent(invitation.workspaceId, "member:joined", {
      userId: user.id,
      name: user.name,
      email: user.email,
      role: invitation.role,
    });

    return NextResponse.json({
      status: "ACCEPTED",
      workspaceId: invitation.workspaceId,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
