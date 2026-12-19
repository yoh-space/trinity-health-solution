// The native Convex session may omit the verified email needed for bootstrap.
// Ask Clerk for the signed "convex" template when those claims are absent.
export async function convexToken(
  getToken: (options: {
    template?: "convex";
    skipCache?: boolean;
  }) => Promise<string | null>,
  claims?: Record<string, unknown> | null,
  skipCache?: boolean,
) {
  const native = claims?.aud === "convex";
  if (!native || !claims.email || claims.email_verified !== true) {
    try {
      const token = await getToken({ template: "convex", skipCache });
      if (token || !native) return token;
    } catch (error) {
      if (!native) throw error;
    }
  }
  return getToken({ skipCache });
}
