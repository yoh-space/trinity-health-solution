"use client";
import { useStaffAccess } from "@/lib/useStaffAccess";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { Bell, CheckCircle2 } from "lucide-react";

type Count = number | "100+";

type QueueCounts = {
  submitted: Count;
  inReview: Count;
  contacted: Count;
  closed: Count;
};

function addCounts(first: Count, second: Count) {
  return first === "100+" || second === "100+" ? "100+" : first + second;
}

function numericCount(value: Count | undefined) {
  return value === "100+" ? 100 : (value ?? 0);
}

export function NotificationBell({
  scope,
}: {
  scope: "client" | "staff" | "admin";
}) {
  const { role, isLoaded } = useStaffAccess();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const isStaff = scope !== "client";

  const clientRequests = useQuery(
    anyApi.careRequests.listMine,
    isLoaded && !isStaff ? {} : "skip",
  ) as
    | Array<{ status: "submitted" | "inReview" | "contacted" | "closed" }>
    | undefined;
  const adminOverview = useQuery(
    anyApi.careRequests.getAdminDashboardOverview,
    isLoaded && isStaff && role === "admin" ? {} : "skip",
  ) as
    | { counts: { clinical: QueueCounts; counselling: QueueCounts } }
    | undefined;
  const clinicalCounts = useQuery(
    anyApi.careRequests.getClinicalQueueCounts,
    isLoaded && scope === "staff" && role === "clinician" ? {} : "skip",
  ) as QueueCounts | undefined;
  const counselorCounts = useQuery(
    anyApi.careRequests.getCounselorQueueCounts,
    isLoaded && scope === "staff" && role === "counselor" ? {} : "skip",
  ) as QueueCounts | undefined;

  const rows: { label: string; href: string; count: number }[] = [];
  for (const status of ["submitted", "inReview"] as const) {
    const label = status === "submitted" ? "New requests" : "In review";
    if (adminOverview && scope === "admin") {
      for (const type of ["clinical", "counselling"] as const) {
        rows.push({
          label: label + " · " + type,
          href: "/admin?tab=triage&type=" + type + "&status=" + status,
          count: numericCount(adminOverview.counts[type][status]),
        });
      }
    } else if (isStaff) {
      rows.push({
        label,
        href: "/staff/requests?status=" + status,
        count: numericCount(
          adminOverview
            ? addCounts(
                adminOverview.counts.clinical[status],
                adminOverview.counts.counselling[status],
              )
            : (clinicalCounts ?? counselorCounts)?.[status],
        ),
      });
    }
  }
  if (!isStaff)
    rows.push({
      label: "Active care requests",
      href: "/portal?tab=requests",
      count: clientRequests?.filter((r) => r.status !== "closed").length ?? 0,
    });
  const count = rows.reduce((n, row) => n + row.count, 0);
  const ready = isStaff
    ? adminOverview || clinicalCounts || counselorCounts
    : clientRequests;
  const badge = (n: number) => (n >= 100 ? "99+" : String(n));
  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Notifications, ${badge(count)} active requests`}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-xl border border-marketing-line bg-marketing-canvas text-marketing-forest hover:bg-marketing-sage"
        onClick={() => setOpen(!open)}
      >
        <Bell size={18} />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-marketing-alert px-1 text-xs font-bold text-marketing-canvas">
            {badge(count)}
          </span>
        )}
      </button>
      {open && (
        <section className="absolute top-12 -right-12 z-50 w-[min(19rem,85vw)] rounded-2xl border border-marketing-line bg-marketing-canvas p-3 text-sm text-marketing-forest shadow-xl sm:right-0">
          <h2 className="p-2 font-semibold">Notifications</h2>
          {count ? (
            rows
              .filter((r) => r.count)
              .map((row) => (
                <Link
                  href={row.href}
                  key={row.href}
                  className="flex items-center justify-between gap-2 rounded-xl p-3 text-left hover:bg-marketing-sage"
                  onClick={() => setOpen(false)}
                >
                  <span>{row.label}</span>
                  <b className="rounded-lg bg-marketing-sage px-2 py-1">
                    {badge(row.count)}
                  </b>
                </Link>
              ))
          ) : (
            <p className="flex gap-2 p-2">
              <CheckCircle2 size={16} />
              {ready ? "No pending requests" : "Checking requests…"}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
