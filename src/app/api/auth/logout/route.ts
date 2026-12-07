import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (user?.sessionId) {
      await prisma.session
        .delete({ where: { id: user.sessionId } })
        .catch(() => {});
    }
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
