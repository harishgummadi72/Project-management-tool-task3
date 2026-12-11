const DEMO_ACCOUNT_EMAILS = new Set([
  "alex@projectflow.dev",
  "maya@projectflow.dev",
  "liam@projectflow.dev",
  "sofia@projectflow.dev",
]);

export function isDemoAccountEmail(email: string): boolean {
  return DEMO_ACCOUNT_EMAILS.has(email.trim().toLowerCase());
}
