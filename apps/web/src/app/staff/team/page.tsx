"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  AdminStaffRoster,
  TeamMemberItem,
} from "@/components/admin/AdminStaffRoster";

export default function StaffTeamPage() {
  const teamPaginationArgs = useMemo(
    () => ({
      paginationOpts: { numItems: 50, cursor: null },
      includeInactive: true,
    }),
    [],
  );

  const teamPage = useQuery(
    anyApi.staff.listTeamMembers,
    teamPaginationArgs,
  ) as { page: TeamMemberItem[] } | undefined;

  return (
    <section className="space-y-6">
      {teamPage === undefined ? (
        <p className="rounded-xl border border-[#dce6dc] bg-white p-5 text-sm text-[#657a6b]">
          Loading team directory...
        </p>
      ) : (
        <AdminStaffRoster teamMembers={teamPage.page} />
      )}
    </section>
  );
}
