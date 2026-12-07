import { NextResponse } from "next/server";
import { VerificationType } from "@prisma/client";
import { sendAppEmail } from "@/lib/email";
import { ApiError, getClientIp, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateSecureToken, hashToken } from "@/lib/security";
import { forgotPasswordSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(429, "Too many reset requests. Please try again later.");
    }

    const body = await request.json();
    const parsed = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
    });

    let devPreviewUrl: string | undefined;

    if (user) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);

      await prisma.$transaction([
        prisma.verificationToken.deleteMany({
          where: {
            identifier: user.email,
            type: VerificationType.PASSWORD_RESET,
          },
        }),
        prisma.verificationToken.create({
          data: {
            identifier: user.email,
            tokenHash,
            type: VerificationType.PASSWORD_RESET,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
          },
        }),
      ]);

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;
      const mail = await sendAppEmail({
        to: user.email,
        subject: "Reset your ProjectFlow password",
        text: `Use this link to reset your password (expires in 1 hour): ${resetUrl}`,
        actionUrl: resetUrl,
      });
      devPreviewUrl = mail.devPreviewUrl;
    }

    return NextResponse.json({
      message:
        "If an account exists for that email, a password reset link has been generated.",
      resetPreviewUrl: devPreviewUrl,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
