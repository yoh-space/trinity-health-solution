"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Drawer } from "../desk/Drawer";
export interface CareRequestItem {
  _id: string;
  requestType: "clinical" | "counselling";
  status: "submitted" | "inReview" | "contacted" | "closed";
  contactMethod?: "email" | "phone";
  contactDetails?: string;
  requestSummary?: string;
  assignedTo?: string;
  assignedStaffName?: string;
  createdAt: number;
}

export interface AvailableStaff {
  _id: string;
  clerkUserId?: string;
  displayName: string;
  role: "clinician" | "counselor" | "admin";
  active: boolean;
  specialty?: string;
  availability?: "available" | "away";
}

const states = {
  submitted: "Submitted",
  inReview: "In review",
  contacted: "Contacted",
  closed: "Closed",
};
export function AdminTriageQueue({
  requests,
  staffList = [],
  compact = false,
  statusFilter = "all",
  roleFilter = "all",
}: {
  requests: CareRequestItem[];
  staffList?: AvailableStaff[];
  compact?: boolean;
  statusFilter?: string;
  roleFilter?: string;
}) {
  const router = useRouter();
  const assign = useMutation(anyApi.careRequests.assignAdminRequest);
  const update = useMutation(anyApi.careRequests.updateAdminRequestStatus);
  const [selection, select] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const current = requests.find((r) => r._id === selection);
  const matches = requests.filter((r) =>
    [r.requestSummary, r.contactDetails, r.assignedStaffName]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  function filter(status: string, type: string) {
    router.push(
      "/admin?" + new URLSearchParams({ tab: "triage", status, type }),
      { scroll: false },
    );
  }
  async function change(task: () => Promise<unknown>) {
    setBusy(true);
    setNotice("");
    try {
      await task();
      select("");
      setNotice("Request updated.");
    } catch {
      setNotice(
        "Unable to update. Check the assignment and scheduled consultations before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="desk-panel">
        <div className="desk-menu-title">
          {compact ? (
            <>
              <h2>Recent requests</h2>
              <Link href="/admin?tab=triage">View queue →</Link>
            </>
          ) : (
            <>
              <h1>Request queue</h1>
              <small>{matches.length} shown</small>
            </>
          )}
        </div>
        {!compact && (
          <div className="desk-filters">
            <input
              aria-label="Search loaded requests"
              placeholder="Search loaded requests"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Request type"
              value={roleFilter}
              onChange={(e) => filter(statusFilter, e.target.value)}
            >
              <option value="all">All services</option>
              <option value="clinical">Clinical</option>
              <option value="counselling">Counselling</option>
            </select>
            <select
              aria-label="Request status"
              value={statusFilter}
              onChange={(e) => filter(e.target.value, roleFilter)}
            >
              <option value="all">All statuses</option>
              {Object.entries(states).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
        {notice && !current && (
          <p role="status" className="p-4">
            {notice}
          </p>
        )}
        {!matches.length && (
          <p className="p-6 text-marketing-muted">No matching requests.</p>
        )}
        {matches.map((r) => (
          <button
            key={r._id}
            className="desk-line"
            onClick={() => {
              select(r._id);
              setNotice("");
            }}
          >
            <span>
              <small className="capitalize">
                {r.requestType} · {new Date(r.createdAt).toLocaleDateString()}
              </small>
              <strong className="line-clamp-2">
                {r.requestSummary || "Consultation request"}
              </strong>
            </span>
            <span className="hidden w-1/5 sm:block">
              {r.assignedStaffName || "Unassigned"}
            </span>
            <span className="desk-pill" data-state={r.status}>
              {states[r.status]}
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </section>
      {current && (
        <Drawer
          title="Request details"
          close={() => {
            select("");
            setNotice("");
          }}
        >
          <div className="flex justify-between">
            <span className="capitalize">{current.requestType}</span>
            <span className="desk-pill" data-state={current.status}>
              {states[current.status]}
            </span>
          </div>
          <h2 className="my-5 text-xl font-semibold">
            {current.requestSummary || "Consultation request"}
          </h2>
          <dl className="desk-facts">
            <div>
              <dt>Received</dt>
              <dd>{new Date(current.createdAt).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="capitalize">{current.contactMethod}</dt>
              <dd>{current.contactDetails || "Unavailable"}</dd>
            </div>
            <div>
              <dt>Assigned practitioner</dt>
              <dd>{current.assignedStaffName || "Unassigned"}</dd>
            </div>
          </dl>
          {notice && (
            <p role="alert" className="mt-4 text-marketing-alert">
              {notice}
            </p>
          )}
          <fieldset disabled={busy} className="mt-5 space-y-6">
            {current.status !== "closed" && (
              <form
                className="desk-filters"
                onSubmit={(e) => {
                  e.preventDefault();
                  const staffProfileId =
                    new FormData(e.currentTarget).get("member") || null;
                  void change(() =>
                    assign({ requestId: current._id, staffProfileId }),
                  );
                }}
              >
                <select
                  name="member"
                  required
                  defaultValue=""
                  aria-label="Choose practitioner"
                >
                  <option disabled value="">
                    Choose practitioner
                  </option>
                  {staffList
                    .filter(
                      (s) =>
                        s.active &&
                        s.role ===
                          (current.requestType === "clinical"
                            ? "clinician"
                            : "counselor"),
                    )
                    .map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.displayName} · {s.availability}
                      </option>
                    ))}
                </select>
                <button className="desk-action">Assign</button>
                {current.assignedTo && (
                  <button
                    type="button"
                    className="desk-text"
                    onClick={() =>
                      change(() =>
                        assign({
                          requestId: current._id,
                          staffProfileId: null,
                        }),
                      )
                    }
                  >
                    Unassign
                  </button>
                )}
              </form>
            )}
            <form
              className="desk-filters"
              onSubmit={(e) => {
                e.preventDefault();
                const status = new FormData(e.currentTarget).get("state");
                void change(() => update({ requestId: current._id, status }));
              }}
            >
              <select
                aria-label="New status"
                name="state"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Change status
                </option>
                {Object.entries(states)
                  .filter(([v]) => v !== current.status)
                  .map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
              </select>
              <button className="desk-action">Update</button>
            </form>
          </fieldset>
        </Drawer>
      )}
    </>
  );
}
