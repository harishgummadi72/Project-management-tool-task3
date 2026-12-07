import { NextResponse } from "next/server";
import { InvitationStatus } from "@prisma/client";
import { ApiError, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/security";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: Params) {
  try {
    const { token } = await context.params;
    const tokenHash = hashToken(token);

    const invitation = await prisma.invitation.findUnique({
      where: { tokenHash },
      include: {
        workspace: { select: { id: true, name: true, description: true } },
        project: { select: { id: true, name: true } },
        invitedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!invitation) {
      throw new ApiError(404, "Invitation not found");
    }

    if (
      invitation.status === InvitationStatus.PENDING &&
      invitation.expiresAt.getTime() <= Date.now()
    ) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.EXPIRED },
      });
      throw new ApiError(410, "This invitation has expired");
    }

    return NextResponse.json({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        workspace: invitation.workspace,
        project: invitation.project,
        invitedBy: invitation.invitedBy,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
