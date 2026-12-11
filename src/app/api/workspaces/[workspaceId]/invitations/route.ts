import { NextResponse } from "next/server";
import { InvitationStatus, Role } from "@prisma/client";
import { createNotificationAndEmit, recordActivity } from "@/lib/activity";
import { sendAppEmail } from "@/lib/email";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireWorkspaceAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitWorkspaceEvent } from "@/lib/realtime";
import { generateSecureToken, hashToken } from "@/lib/security";
import { inviteMemberSchema } from "@/lib/validations";
import { isDemoAccountEmail } from "@/lib/demo-access";

type Params = { params: Promise<{ workspaceId: string }> };

export async function POST(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { workspaceId } = await context.params;
    const access = await requireWorkspaceAccess(workspaceId, user.id, Role.ADMIN);

    const body = await request.json();
    const parsed = inviteMemberSchema.parse(body);

    if (parsed.role === Role.OWNER && access.role !== Role.OWNER) {
      throw new ApiError(403, "Only workspace owners can invite another owner");
    }

    if (isDemoAccountEmail(parsed.email)) {
      throw new ApiError(403, "Demo accounts can only use the sample workspace");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: parsed.email },
    });

    if (existingUser) {
      const existingMember = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: { workspaceId, userId: existingUser.id },
        },
      });
      if (existingMember) {
        throw new ApiError(409, "This user is already a member of the workspace");
      }
    }

    const rawToken = generateSecureToken(24);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.invitation.create({
      data: {
        email: parsed.email,
        workspaceId,
        projectId: parsed.projectId ?? null,
        role: parsed.role,
        tokenHash,
        status: InvitationStatus.PENDING,
        invitedById: user.id,
        expiresAt,
      },
      include: {
        workspace: { select: { id: true, name: true } },
        invitedBy: { select: { id: true, name: true } },
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const inviteUrl = `${appUrl}/invitations/${rawToken}`;

    const mail = await sendAppEmail({
      to: parsed.email,
      subject: `${user.name} invited you to ${access.workspace.name} on ProjectFlow`,
      text: `You have been invited to join ${access.workspace.name}. Accept here: ${inviteUrl}`,
      actionUrl: inviteUrl,
    });

    if (existingUser) {
      await createNotificationAndEmit({
        userId: existingUser.id,
        actorId: user.id,
        workspaceId,
        projectId: parsed.projectId ?? null,
        type: "WORKSPACE_INVITATION",
        title: `Invitation to ${access.workspace.name}`,
        message: `${user.name} invited you to join ${access.workspace.name} as ${parsed.role}`,
        link: `/invitations/${rawToken}`,
      });
    }

    await recordActivity({
      workspaceId,
      projectId: parsed.projectId ?? null,
      actorId: user.id,
      action: "MEMBER_INVITED",
      entityType: "INVITATION",
      entityId: invitation.id,
      metadata: { email: parsed.email, role: parsed.role },
    });

    emitWorkspaceEvent(workspaceId, "member:invited", {
      invitationId: invitation.id,
      email: parsed.email,
      role: parsed.role,
    });

    return NextResponse.json(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expiresAt,
        },
        inviteUrl,
        devPreviewUrl: mail.devPreviewUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
