"use client";

import { Snapshot } from "@/components/services/ServiceControls";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { ArrowLeft } from "lucide-react";

interface StaffRequestDetails {
  _id: string;
  requestType: "clinical" | "counselling";
  contactMethod: "email" | "phone";
  contactDetails: string;
  requestSummary?: string;
  status: "submitted" | "inReview" | "contacted" | "closed";
  createdAt: number;
  updatedAt: number;
  assignedToMe: boolean;
  assignedToName?: string;
}

export default function StaffClientPage() {
  const params = useParams<{ clientId: string }>();
  const request = useQuery(anyApi.careRequests.getStaffRequestDetails, {
    requestId: params.clientId,
  }) as StaffRequestDetails | null | undefined;

  return (
    <section>
      <Link
        className="desk-text inline-flex items-center gap-2"
        href="/staff/clients"
      >
        <ArrowLeft size={15} /> Assigned cases
      </Link>
      {request === undefined ? (
        <p role="status">Loading case…</p>
      ) : !request ? (
        <p>This case is unavailable.</p>
      ) : (
        <>
          <div className="desk-heading mt-7">
            <p className="desk-kicker">{request.requestType} consultation</p>
            <span className="desk-pill" data-state={request.status}>
              {request.status === "inReview" ? "In review" : request.status}
            </span>
          </div>
          <h1 className="mt-3">{request.requestSummary || "Care request"}</h1>
          {request.assignedToMe && request.status !== "closed" && (
            <Snapshot key={request._id} id={request._id} />
          )}
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <section className="desk-panel p-6">
              <h2 className="text-lg font-semibold">Care contact</h2>
              <dl className="desk-facts">
                <div>
                  <dt className="capitalize">{request.contactMethod}</dt>
                  <dd>
                    {request.contactDetails ||
                      "Visible to the assigned practitioner"}
                  </dd>
                </div>
                <div>
                  <dt>Assigned practitioner</dt>
                  <dd>{request.assignedToName || "Unassigned"}</dd>
                </div>
              </dl>
            </section>
            <section className="desk-panel p-6">
              <h2 className="text-lg font-semibold">Case timeline</h2>
              <dl className="desk-facts">
                <div>
                  <dt>Received</dt>
                  <dd>{new Date(request.createdAt).toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Last update</dt>
                  <dd>{new Date(request.updatedAt).toLocaleString()}</dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      )}
    </section>
  );
}
