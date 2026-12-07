import { NextResponse } from "next/server";
import { VerificationType } from "@prisma/client";
import { ApiError, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken } from "@/lib/security";
import { resetPasswordSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.parse(body);

    const tokenHash = hashToken(parsed.token);
    const record = await prisma.verificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.type !== VerificationType.PASSWORD_RESET ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new ApiError(400, "Reset token is invalid or expired");
    }

    const user = await prisma.user.findUnique({
      where: { email: record.identifier },
    });

    if (!user) {
      throw new ApiError(404, "Account not found");
    }

    const newHash = await hashPassword(parsed.password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      }),
      prisma.verificationToken.delete({ where: { id: record.id } }),
      // Invalidate active sessions after password reset
      prisma.session.deleteMany({ where: { userId: user.id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
