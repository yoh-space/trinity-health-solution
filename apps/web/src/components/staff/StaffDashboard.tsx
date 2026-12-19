"use client";
import { useStaffAccess } from "@/lib/useStaffAccess";

import Link from "next/link";
import { useState } from "react";
import { Overview } from "../desk/Overview";
import { RequestCard } from "./StaffQueues";
import { usePaginatedQuery, useQuery } from "convex/react";
import { anyApi } from "convex/server";

type Count = number | "100+";

interface QueueCounts {
  submitted: Count;
  inReview: Count;
  contacted: Count;
  closed: Count;
}

interface RequestRow {
  assignedToMe?: boolean;
  _id: string;
  requestType: "clinical" | "counselling";
  status: "submitted" | "inReview" | "contacted" | "closed";
  requestSummary?: string;
  createdAt: number;
}

interface AppointmentRow {
  _id: string;
  requestId: string;
  requestType: "clinical" | "counselling";
  requestSummary?: string;
  scheduledAt: number;
  durationMinutes: number;
  format: "online" | "inPerson";
  staffName?: string;
}

function addCounts(first: Count, second: Count): Count {
  return first === "100+" || second === "100+" ? "100+" : first + second;
}

export function StaffDashboard() {
  const { role, isLoaded } = useStaffAccess();
  const [now] = useState(() => Date.now());

  const adminOverview = useQuery(
    anyApi.careRequests.getAdminDashboardOverview,
    role === "admin" ? {} : "skip",
  ) as
    | {
        counts: { clinical: QueueCounts; counselling: QueueCounts };
      }
    | undefined;
  const clinicalCounts = useQuery(
    anyApi.careRequests.getClinicalQueueCounts,
    role === "clinician" ? {} : "skip",
  ) as QueueCounts | undefined;
  const counselorCounts = useQuery(
    anyApi.careRequests.getCounselorQueueCounts,
    role === "counselor" ? {} : "skip",
  ) as QueueCounts | undefined;

  const clinicalQueue = usePaginatedQuery(
    anyApi.careRequests.listClinicalQueuePage,
    role === "clinician" ? { status: "submitted" as const } : "skip",
    { initialNumItems: 5 },
  );
  const counselorQueue = usePaginatedQuery(
    anyApi.careRequests.listCounselorQueue,
    role === "counselor" ? { status: "submitted" as const } : "skip",
    { initialNumItems: 5 },
  );
  const adminQueue = usePaginatedQuery(
    anyApi.careRequests.listAdminQueuePage,
    role === "admin"
      ? { requestType: "all" as const, status: "all" as const }
      : "skip",
    { initialNumItems: 5 },
  );

  const staffAppointments = useQuery(
    anyApi.appointments.listMyAppointments,
    role && role !== "admin" ? {} : "skip",
  ) as AppointmentRow[] | undefined;
  const adminAppointments = useQuery(
    anyApi.appointments.listUpcomingForAdmin,
    role === "admin" ? { now } : "skip",
  ) as AppointmentRow[] | undefined;

  if (!isLoaded) {
    return <p className="text-sm text-[#68796d]">Loading staff workspace...</p>;
  }

  if (!role) {
    return (
      <section className="rounded-2xl border border-[#dce8de] bg-white p-8">
        <h1 className="text-xl font-semibold text-[#163826]">
          Staff access is not assigned
        </h1>
        <p className="mt-2 text-sm text-[#68796d]">
          Ask an administrator to add your verified account to the staff
          directory.
        </p>
      </section>
    );
  }

  const counts =
    role === "admin"
      ? adminOverview && {
          submitted: addCounts(
            adminOverview.counts.clinical.submitted,
            adminOverview.counts.counselling.submitted,
          ),
          inReview: addCounts(
            adminOverview.counts.clinical.inReview,
            adminOverview.counts.counselling.inReview,
          ),
          contacted: addCounts(
            adminOverview.counts.clinical.contacted,
            adminOverview.counts.counselling.contacted,
          ),
          closed: addCounts(
            adminOverview.counts.clinical.closed,
            adminOverview.counts.counselling.closed,
          ),
        }
      : role === "clinician"
        ? clinicalCounts
        : counselorCounts;
  const requests = (
    role === "admin"
      ? adminQueue.results
      : role === "clinician"
        ? clinicalQueue.results
        : counselorQueue.results
  ) as RequestRow[];
  const appointments = (
    role === "admin" ? adminAppointments : staffAppointments
  )?.filter((appointment) => appointment.scheduledAt >= now);

  return (
    <>
      <Overview
        submitted={counts?.submitted}
        review={counts?.inReview}
        appointments={appointments}
      />
      <div className="desk-panel">
        <div className="desk-menu-title">
          <h2>{role === "admin" ? "Recent requests" : "New requests"}</h2>
          <Link
            href={
              role === "admin"
                ? "/staff/requests?status=all"
                : "/staff/requests"
            }
          >
            View queue →
          </Link>
        </div>
        {requests.map((request) => (
          <RequestCard key={request._id} request={request} />
        ))}
        {!requests.length && (
          <p className="p-5 text-marketing-muted">
            {counts ? "No requests to display." : "Loading requests…"}
          </p>
        )}
      </div>
    </>
  );
}
