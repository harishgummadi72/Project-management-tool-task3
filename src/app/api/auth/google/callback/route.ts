import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createUserSession, setSessionCookie } from "@/lib/auth";
import { getClientIp } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("pf_oauth_state")?.value;
  cookieStore.delete("pf_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/signin?error=oauth_state", request.url));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/signin?error=google_not_configured", request.url)
    );
  }

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const redirectUri = `${appUrl}/api/auth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/signin?error=oauth_token", request.url));
    }

    const tokens = await tokenRes.json();
    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );

    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL("/signin?error=oauth_profile", request.url));
    }

    const profile = (await userInfoRes.json()) as {
      id: string;
      email: string;
      name: string;
      picture?: string;
      verified_email?: boolean;
    };

    const email = profile.email.toLowerCase();

    const user = await prisma.$transaction(async (tx) => {
      let existingUser = await tx.user.findUnique({ where: { email } });
      if (!existingUser) {
        existingUser = await tx.user.create({
          data: {
            email,
            name: profile.name || email.split("@")[0],
            image: profile.picture ?? null,
            emailVerified: profile.verified_email ? new Date() : null,
          },
        });
      } else if (!existingUser.image && profile.picture) {
        existingUser = await tx.user.update({
          where: { id: existingUser.id },
          data: {
            image: profile.picture,
            emailVerified: existingUser.emailVerified ?? new Date(),
          },
        });
      }

      await tx.account.upsert({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId: profile.id,
          },
        },
        update: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: tokens.expires_in
            ? Math.floor(Date.now() / 1000) + Number(tokens.expires_in)
            : null,
        },
        create: {
          userId: existingUser.id,
          provider: "google",
          providerAccountId: profile.id,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          tokenType: tokens.token_type,
          scope: tokens.scope,
        },
      });

      return existingUser;
    });

    const { cookieToken, expiresAt } = await createUserSession(user.id, {
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    await setSessionCookie(cookieToken, expiresAt);

    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (err) {
    console.error("Google OAuth error:", err);
    return NextResponse.redirect(new URL("/signin?error=oauth_failed", request.url));
  }
}
