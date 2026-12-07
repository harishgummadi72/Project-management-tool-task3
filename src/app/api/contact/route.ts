import { NextResponse } from "next/server";
import { ApiError, getClientIp, handleApiError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizePlainText } from "@/lib/security";
import { contactSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(429, "Too many inquiries submitted. Please try again later.");
    }

    const body = await request.json();
    const parsed = contactSchema.parse(body);

    const saved = await prisma.contactSubmission.create({
      data: {
        name: sanitizePlainText(parsed.name),
        email: parsed.email,
        subject: sanitizePlainText(parsed.subject),
        message: sanitizePlainText(parsed.message),
      },
    });

    return NextResponse.json({ id: saved.id, submitted: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
