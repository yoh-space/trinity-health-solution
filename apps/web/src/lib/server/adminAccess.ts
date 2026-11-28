import "server-only";

const configuredAdminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export const ADMIN_EMAILS = new Set(configuredAdminEmails);

export function isAdminAccessConfigured() {
  return ADMIN_EMAILS.size > 0;
}

export function isConfiguredAdminEmail(email?: string) {
  return Boolean(email && ADMIN_EMAILS.has(email.trim().toLowerCase()));
}
