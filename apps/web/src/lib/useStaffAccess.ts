"use client";
import { useConvexAuth, useQueries } from "convex/react";
import { anyApi } from "convex/server";

type Access = {
  role: "admin" | "clinician" | "counselor" | null;
  status:
    | "active"
    | "inactive"
    | "unassigned"
    | "duplicate"
    | "issuer"
    | "signedOut";
};
const signedInQueries = { access: { query: anyApi.staff.myAccess, args: {} } };
const signedOutQueries = {};
export function useStaffAccess() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const queries = isAuthenticated ? signedInQueries : signedOutQueries;
  const { access } = useQueries(queries);
  const result: Access | undefined =
    isAuthenticated && !(access instanceof Error) ? access : undefined;
  return {
    isLoaded: !isLoading && (!isAuthenticated || access !== undefined),
    role: result?.role ?? null,
    status: !isAuthenticated ? "signedOut" : (result?.status ?? "unavailable"),
  } as const;
}
