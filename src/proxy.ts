import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionJwt } from "./lib/session-core";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/workspaces",
  "/projects",
  "/calendar",
  "/analytics",
  "/notifications",
  "/settings",
  "/search",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const verified = sessionToken ? await verifySessionJwt(sessionToken) : null;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !verified) {
    const signInUrl = new URL("/signin", request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/workspaces/:path*",
    "/projects/:path*",
    "/calendar/:path*",
    "/analytics/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/search/:path*",
  ],
};
