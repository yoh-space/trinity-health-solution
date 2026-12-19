"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Inbox,
  ListChecks,
  Users,
} from "lucide-react";
import type { DayCalendarAppointment } from "../appointments/AppointmentDayCalendar";
import { useUser } from "@clerk/nextjs";
type Count = number | string;
export function Overview({
  submitted,
  review,
  available,
  appointments,
  admin = false,
}: {
  submitted?: Count;
  review?: Count;
  available?: number;
  appointments?: DayCalendarAppointment[];
  admin?: boolean;
}) {
  const { user } = useUser();
  const requests = admin
    ? "/admin?tab=triage&status="
    : "/staff/requests?status=";
  const calendar = admin ? "/admin?tab=appointments" : "/staff/appointments";
  const metrics = [
    {
      label: "New requests",
      value: submitted,
      icon: Inbox,
      href: requests + "submitted",
    },
    {
      label: "In review",
      value: review,
      icon: ListChecks,
      href: requests + "inReview",
    },
    {
      label: "Upcoming visits",
      value: appointments?.length,
      icon: CalendarDays,
      href: calendar,
    },
    ...(admin
      ? [
          {
            label: "Team available",
            value: available,
            icon: Users,
            href: "/admin?tab=roster",
          },
        ]
      : []),
  ];
  const next = appointments?.[0];
  return (
    <section className="desk-intro">
      <div className="desk-heading">
        <div>
          <p className="desk-kicker">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1>
            {user?.firstName ? "Welcome, " + user.firstName : "Care overview"}
          </h1>
        </div>
        <Link className="desk-action" href={requests + "submitted"}>
          Review requests <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="desk-metrics">
        {metrics.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <span>
              <Icon size={17} />
              {label}
            </span>
            <b>{value ?? "—"}</b>
            <ChevronRight size={16} />
          </Link>
        ))}
      </div>
      <Link href={calendar} className="desk-next">
        <CalendarDays size={20} />
        <strong>Next consultation</strong>
        {next ? (
          <>
            <span>
              {new Date(next.scheduledAt).toLocaleString("en-GB", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              · {next.durationMinutes} min
            </span>
            <span className="capitalize">
              {next.requestType} ·{" "}
              {next.format === "online" ? "Online" : "In person"}
            </span>
            <span>{next.staffName}</span>
          </>
        ) : (
          <span>
            {appointments ? "No visits scheduled" : "Checking schedule…"}
          </span>
        )}
        <ArrowUpRight className="ml-auto" size={18} />
      </Link>
    </section>
  );
}
