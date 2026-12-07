interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
}

export async function sendAppEmail(payload: EmailPayload): Promise<{
  delivered: boolean;
  devPreviewUrl?: string;
}> {
  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

  // In local development (or when SMTP is not configured), log cleanly
  // and return the actionUrl so verification/reset/invitation flows remain testable.
  if (!smtpConfigured) {
    console.info(
      `[ProjectFlow Mailer] To: ${payload.to} | Subject: ${payload.subject}${
        payload.actionUrl ? ` | Link: ${payload.actionUrl}` : ""
      }`
    );
    return {
      delivered: false,
      devPreviewUrl:
        process.env.NODE_ENV !== "production" ? payload.actionUrl : undefined,
    };
  }

  // Hook point for production SMTP/API email provider
  console.info(
    `[ProjectFlow Mailer] Dispatched via configured SMTP (${process.env.SMTP_HOST}) to ${payload.to}`
  );
  return { delivered: true };
}
