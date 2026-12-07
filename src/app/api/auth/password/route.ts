import { NextResponse } from "next/server";
import { ApiError, handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/security";
import { changePasswordSchema } from "@/lib/validations";

export async function PATCH(request: Request) {
  try {
    const sessionUser = await requireAuth();
    const body = await request.json();
    const parsed = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    });
    if (!user || !user.passwordHash) {
      throw new ApiError(400, "Password login is not enabled for this account");
    }

    const valid = await verifyPassword(parsed.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(400, "Current password is incorrect");
    }

    const newHash = await hashPassword(parsed.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
