import { NextResponse } from "next/server";
import { VerificationType } from "@prisma/client";
import {
  createUserSession,
  setSessionCookie,
} from "@/lib/auth";
import { sendAppEmail } from "@/lib/email";
import { ApiError, getClientIp, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  sanitizePlainText,
} from "@/lib/security";
import { registerSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(429, "Too many registration attempts. Please try again later.");
    }

    const body = await request.json();
    const parsed = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
    });

    if (existing) {
      throw new ApiError(409, "An account with this email already exists");
    }

    const passwordHash = await hashPassword(parsed.password);
    const rawVerifyToken = generateSecureToken(32);
    const verifyTokenHash = hashToken(rawVerifyToken);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: sanitizePlainText(parsed.name),
          email: parsed.email,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          emailVerified: true,
          theme: true,
          createdAt: true,
        },
      });

      await tx.verificationToken.create({
        data: {
          identifier: created.email,
          tokenHash: verifyTokenHash,
          type: VerificationType.EMAIL_VERIFY,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return created;
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${rawVerifyToken}`;

    const mailResult = await sendAppEmail({
      to: user.email,
      subject: "Verify your ProjectFlow account",
      text: `Welcome to ProjectFlow, ${user.name}! Verify your email here: ${verifyUrl}`,
      actionUrl: verifyUrl,
    });

    const { cookieToken, expiresAt } = await createUserSession(user.id, {
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    await setSessionCookie(cookieToken, expiresAt);

    return NextResponse.json(
      {
        user,
        verificationPreviewUrl: mailResult.devPreviewUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
