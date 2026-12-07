import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import { generateSecureToken, hashToken } from "./security";

export const SESSION_COOKIE_NAME = "pf_session";
export const WORKSPACE_COOKIE_NAME = "pf_workspace";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "projectflow-dev-fallback-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: Date | null;
  jobTitle: string | null;
  bio: string | null;
  theme: string;
  emailNotifications: boolean;
  sessionId: string;
}

export async function signSessionJwt(payload: {
  sid: string;
  uid: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionJwt(
  token: string
): Promise<{ sid: string; uid: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.sid === "string" && typeof payload.uid === "string") {
      return { sid: payload.sid, uid: payload.uid };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createUserSession(
  userId: string,
  meta?: { userAgent?: string; ipAddress?: string }
): Promise<{ cookieToken: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const session = await prisma.session.create({
    data: {
      sessionToken: tokenHash,
      userId,
      expiresAt,
      userAgent: meta?.userAgent?.slice(0, 255),
      ipAddress: meta?.ipAddress?.slice(0, 64),
    },
  });

  const cookieToken = await signSessionJwt({
    sid: session.id,
    uid: userId,
  });

  return { cookieToken, expiresAt };
}

export async function getUserFromSessionToken(
  cookieToken: string | undefined
): Promise<SessionUser | null> {
  if (!cookieToken) return null;

  const decoded = await verifySessionJwt(cookieToken);
  if (!decoded) return null;

  const session = await prisma.session.findUnique({
    where: { id: decoded.sid },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          emailVerified: true,
          jobTitle: true,
          bio: true,
          theme: true,
          emailNotifications: true,
        },
      },
    },
  });

  if (!session || session.userId !== decoded.uid) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return {
    ...session.user,
    sessionId: session.id,
  };
}

export function parseCookieHeader(
  cookieHeader: string | undefined,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}
