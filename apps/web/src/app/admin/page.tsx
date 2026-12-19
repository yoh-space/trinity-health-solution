"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useStaffAccess } from "@/lib/useStaffAccess";
import Loading from "./loading";

const AdminManager = dynamic(() => import("./AdminManager"), {
  ssr: false,
  loading: Loading,
});

const messages = {
  signedOut: "Sign in again to connect your account to the publisher desk.",
  inactive:
    "Your staff profile is inactive. Ask an administrator to review it.",
  duplicate:
    "Multiple staff records are linked to your account. Ask an administrator to review the linked Clerk ID.",
  issuer:
    "Your sign-in provider does not match the configured staff provider. Contact Trinity support.",
  unavailable: "We couldn’t check your permissions. Please try again shortly.",
  unassigned:
    "Ask a Trinity administrator to link your Clerk account to an active administrator profile.",
  active: "Your staff role does not include publishing permissions.",
};

export default function AdminPage() {
  const { role, isLoaded, status } = useStaffAccess();
  if (!isLoaded) return <Loading />;
  if (role === "admin") return <AdminManager />;
  return (
    <main className="grid min-h-screen place-items-center bg-marketing-canvas px-6 text-center text-marketing-forest">
      <section className="max-w-md" role="alert">
        <h1 className="text-2xl font-semibold">
          {status === "unavailable"
            ? "Access check unavailable"
            : "Administrator access required"}
        </h1>
        <p className="my-4">{messages[status]}</p>
        <Link href="/" className="text-marketing-primary underline">
          Return home
        </Link>
      </section>
    </main>
  );
}
