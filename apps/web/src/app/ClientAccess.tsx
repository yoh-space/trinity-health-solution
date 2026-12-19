"use client";
import { useAuth, useClerk } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { usePathname } from "next/navigation";
import { useEffect, Fragment, type ReactNode } from "react";
import { anyApi as api } from "convex/server";

export function ClientAccess({ children }: { children: ReactNode }) {
  const { userId, isLoaded } = useAuth();
  const { openUserProfile, redirectToSignIn, signOut } = useClerk();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const path = usePathname();
  const protectedPage =
    /^\/(profile|notes|portal|ask-opal|nutrition\/(calculator|meal-plans|infant-feeding|ncd))(\/|$)/.test(
      path,
    );
  const verified = useQuery(
    api.onboarding.canUseCare,
    protectedPage && isAuthenticated ? {} : "skip",
  );
  const ensure = useMutation(api.onboarding.ensureHealthProfile);
  useEffect(() => {
    if (userId && isAuthenticated && (!protectedPage || verified))
      void ensure({}).catch(() =>
        console.warn("Health profile sync pending. Will retry on next visit."),
      );
  }, [userId, isAuthenticated, protectedPage, verified, ensure]);
  useEffect(() => {
    if (protectedPage && isLoaded && !userId)
      void redirectToSignIn({ redirectUrl: window.location.href });
  }, [protectedPage, isLoaded, userId, redirectToSignIn]);
  if (protectedPage && (!userId || !verified)) {
    if (!userId || isLoading || (isAuthenticated && verified === undefined))
      return (
        <main role="status" className="p-10 text-center">
          Checking your account…
        </main>
      );
    return (
      <main className="mx-auto max-w-lg space-y-5 p-10 text-marketing-ink">
        <h1 className="text-2xl font-bold">Confirm your account</h1>
        <p>
          Check your verified email, then try signing in again. If this
          continues, please contact Trinity.
        </p>
        <button className="underline" onClick={() => openUserProfile()}>
          Manage account
        </button>
        <button
          className="ml-6 underline"
          onClick={() => void signOut({ redirectUrl: "/" })}
        >
          Sign out
        </button>
      </main>
    );
  }
  return <Fragment key={userId ?? "public"}>{children}</Fragment>;
}
