import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";
import { profileUpdateSchema } from "@/lib/validations";

export async function GET() {
  try {
    const user = await requireAuth();
    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const parsed = profileUpdateSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.name !== undefined ? { name: sanitizePlainText(parsed.name) } : {}),
        ...(parsed.jobTitle !== undefined
          ? { jobTitle: parsed.jobTitle ? sanitizePlainText(parsed.jobTitle) : null }
          : {}),
        ...(parsed.bio !== undefined
          ? { bio: parsed.bio ? sanitizePlainText(parsed.bio) : null }
          : {}),
        ...(parsed.theme !== undefined ? { theme: parsed.theme } : {}),
        ...(parsed.emailNotifications !== undefined
          ? { emailNotifications: parsed.emailNotifications }
          : {}),
      },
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
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
