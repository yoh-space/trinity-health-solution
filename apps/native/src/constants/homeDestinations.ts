/**
 * Explicit Home service destinations (UX Phase 2). Unknown internal
 * links fall back to Home, never to Care.
 */
export type HomeDestination =
  | { kind: "external"; url: string }
  | { kind: "route"; path: string };

export function resolveHomeDestination(
  href: string,
  isSignedIn: boolean,
): HomeDestination {
  const url = href.trim();
  if (/^https?:\/\//i.test(url)) return { kind: "external", url };
  const path = url.toLowerCase();
  const route = (signedInPath: string, guestPath: string): HomeDestination => ({
    kind: "route",
    path: isSignedIn ? signedInPath : guestPath,
  });
  if (path.includes("ask-opal") || path.includes("opal")) {
    return route("/(app)/(tabs)/opal", "/public/opal");
  }
  if (path.includes("pantry") || path.includes("infant")) {
    return { kind: "route", path: "/public/infant-feeding" };
  }
  if (
    path.includes("nutrition") ||
    path.includes("food") ||
    path.includes("meal")
  ) {
    return route("/(app)/(tabs)/food", "/public/food");
  }
  if (path.includes("calculator")) {
    return { kind: "route", path: "/calculator" };
  }
  if (path.includes("maternal") || path.includes("pregnancy")) {
    return { kind: "route", path: "/maternal" };
  }
  if (path.includes("learn") || path.includes("lesson")) {
    return route("/(app)/(tabs)/learn", "/public/learn");
  }
  if (path.includes("care") || path.includes("consult")) {
    return route("/(app)/(tabs)/care", "/public/care");
  }
  return route("/(app)/(tabs)", "/public/home");
}
