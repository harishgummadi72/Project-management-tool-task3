import { NextResponse } from "next/server";
import { createUserSession, setSessionCookie } from "@/lib/auth";
import { ApiError, getClientIp, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(429, "Too many login attempts. Please wait a few minutes.");
    }

    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
    });

    if (!user || !user.passwordHash) {
      throw new ApiError(401, "Invalid email or password");
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Invalid email or password");
    }

    const { cookieToken, expiresAt } = await createUserSession(user.id, {
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    await setSessionCookie(cookieToken, expiresAt);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        emailVerified: user.emailVerified,
        jobTitle: user.jobTitle,
        bio: user.bio,
        theme: user.theme,
        emailNotifications: user.emailNotifications,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
