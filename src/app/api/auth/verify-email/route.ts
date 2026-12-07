import { NextResponse } from "next/server";
import { VerificationType } from "@prisma/client";
import { ApiError, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const { token } = await request.json();
    if (!token || typeof token !== "string") {
      throw new ApiError(400, "Verification token is required");
    }

    const tokenHash = hashToken(token);
    const record = await prisma.verificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.type !== VerificationType.EMAIL_VERIFY ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new ApiError(400, "Verification token is invalid or expired");
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { email: record.identifier },
        data: { emailVerified: new Date() },
      }),
      prisma.verificationToken.delete({ where: { id: record.id } }),
    ]);

    return NextResponse.json({ verified: true });
  } catch (err) {
    return handleApiError(err);
  }
}
