import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  getUserFromSessionToken,
  type SessionUser,
} from "./session-core";

export * from "./session-core";

const useSecureCookies =
  process.env.NODE_ENV === "production" &&
  (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false);

export async function setSessionCookie(
  cookieToken: string,
  expiresAt: Date
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, cookieToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecureCookies,
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getUserFromSessionToken(token);
}
