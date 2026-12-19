"use client";
import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useStaffAccess } from "@/lib/useStaffAccess";
import { Workspace } from "../desk/Workspace";
export function StaffShell({ children }: { children: ReactNode }) {
  const { isLoaded, role } = useStaffAccess();
  const path = usePathname();
  if (!isLoaded)
    return (
      <p className="p-8" role="status">
        Checking staff access…
      </p>
    );
  if (!role || (path === "/staff/team" && role !== "admin"))
    return (
      <section className="p-10 text-center text-marketing-forest">
        <h1>Staff access required</h1>
        <Link className="underline" href="/">
          Return home
        </Link>
      </section>
    );
  return (
    <Workspace role={role}>
      <Suspense fallback={<p>Loading desk…</p>}>{children}</Suspense>
    </Workspace>
  );
}
