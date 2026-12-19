export const AUTHENTICATED_HOME_TABS = "/(app)/(tabs)" as const;
export const AUTHENTICATED_CARE_TAB = "/(app)/(tabs)/care" as const;
export const AUTHENTICATED_PROFILE_TAB = "/(app)/(tabs)/profile" as const;

export type AuthReturnRoute =
  | typeof AUTHENTICATED_HOME_TABS
  | typeof AUTHENTICATED_CARE_TAB
  | typeof AUTHENTICATED_PROFILE_TAB
  | "/(app)/(tabs)/opal" | "/(app)/(tabs)/food" | "/(app)/(tabs)/saved" | "/public/infant-feeding" | "/onboarding";

export const PUBLIC_OPAL_ROUTE = "/public/opal" as const;
export const AUTHENTICATED_OPAL_TAB = "/(app)/(tabs)/opal" as const;

/** Ask Opal destination for the current auth state. */
export function opalRouteFor(isSignedIn: boolean | undefined) {
  return isSignedIn ? AUTHENTICATED_OPAL_TAB : PUBLIC_OPAL_ROUTE;
}

/**
 * Destination for the /explore compatibility deep link.
 * Returns null while Clerk is still loading so callers render nothing
 * instead of bouncing a signed-in user through the guest shell.
 */
export function resolveExploreRoute(
  isLoaded: boolean,
  isSignedIn: boolean | undefined,
) {
  if (!isLoaded) return null;
  return opalRouteFor(isSignedIn);
}
