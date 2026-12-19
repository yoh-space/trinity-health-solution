import type { Auth, UserIdentity } from "convex/server";
import type { QueryCtx } from "./_generated/server";

type AuthenticatedContext = { auth: Auth };
type StaffDatabaseContext = { auth: Auth; db: QueryCtx["db"] };
export type StaffRole = "counselor" | "clinician" | "admin";

const configuredAdminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export const ADMIN_EMAILS = new Set(configuredAdminEmails);

export function isAdminAccessConfigured(): boolean {
  return ADMIN_EMAILS.size > 0;
}

export function isDesignatedAdminEmail(email?: string): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.toLowerCase().trim());
}

export function getEffectiveRole(identity: {
  email?: string;
  emailVerified?: boolean;
  role?: string;
}): StaffRole | undefined {
  if (
    identity.emailVerified === true &&
    isDesignatedAdminEmail(identity.email)
  ) {
    return "admin";
  }
  if (
    identity.role === "admin" ||
    identity.role === "clinician" ||
    identity.role === "counselor"
  ) {
    return identity.role as StaffRole;
  }
  return undefined;
}

export const requireIdentity = async (ctx: AuthenticatedContext) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Authentication required.");
  return identity;
};

// A directory entry is authoritative for its Clerk account. Never match staff
// by display email or let a stale role claim undo deactivation.
export async function staffAccess(
  ctx: StaffDatabaseContext,
  identity: UserIdentity,
) {
  const issuer =
    process.env.CLERK_JWT_ISSUER_DOMAIN?.trim().replace(/\/$/, "") ||
    "https://clerk.trinityhealthsolution.com.et";
  if (identity.issuer.replace(/\/$/, "") !== issuer)
    return { role: null, status: "issuer" } as const;

  const profiles = await ctx.db
    .query("staffProfiles")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
    .take(11);
  // Equivalent active records agree on access. Mixed records need human review.
  if (
    profiles.length > 10 ||
    profiles.some(
      (row) =>
        row.role !== profiles[0].role || row.active !== profiles[0].active,
    )
  )
    return { role: null, status: "duplicate" } as const;
  const profile = profiles[0];
  if (profile) {
    if (!profile.active) return { role: null, status: "inactive" } as const;
    return { role: profile.role, status: "active" } as const;
  }
  // Bootstrap only. A verified allowlist entry doesn't create a permanent grant.
  if (identity.emailVerified === true && isDesignatedAdminEmail(identity.email))
    return { role: "admin", status: "active" } as const;
  return { role: null, status: "unassigned" } as const;
}

export async function getActiveStaffIdentity(
  ctx: StaffDatabaseContext,
  role: StaffRole,
) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  const access = await staffAccess(ctx, identity);
  return access.role === role ? { ...identity, role } : null;
}

export async function requireActiveStaff(
  ctx: StaffDatabaseContext,
  role: StaffRole,
) {
  const identity = await getActiveStaffIdentity(ctx, role);
  if (!identity) throw new Error(`${role} access required.`);
  return identity;
}

export const requireAdmin = (ctx: StaffDatabaseContext) =>
  requireActiveStaff(ctx, "admin");

// Legacy rows use Clerk subject alone. Only the deployment's own issuer may
// resolve those rows. New profile ownership uses the full token identifier.
export async function clientIdentity(ctx: AuthenticatedContext) {
  const user = await ctx.auth.getUserIdentity();
  const issuer =
    process.env.CLERK_JWT_ISSUER_DOMAIN?.trim() ||
    "https://clerk.trinityhealthsolution.com.et";
  if (
    !user?.subject ||
    !user.tokenIdentifier ||
    !user.email?.trim() ||
    user.emailVerified !== true ||
    user.issuer.replace(/\/$/, "") !== issuer.replace(/\/$/, "")
  )
    return null;
  return user;
}

export async function requireClient(ctx: AuthenticatedContext) {
  const user = await clientIdentity(ctx);
  if (!user)
    throw new Error("Sign in with Google or a verified email to continue.");
  return user;
}
