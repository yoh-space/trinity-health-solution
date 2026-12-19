"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Video } from "lucide-react";

import { Drawer } from "../desk/Drawer";
export interface DayCalendarAppointment {
  requestId: string;
  _id: string;
  requestType: "clinical" | "counselling";
  requestSummary?: string;
  staffName?: string;
  scheduledAt: number;
  durationMinutes: number;
  format: "online" | "inPerson";
  status?: "scheduled" | "completed" | "cancelled";
}

interface AppointmentDayCalendarProps {
  appointments: DayCalendarAppointment[];
  onComplete?: (appointmentId: string) => Promise<boolean>;
  onCancel?: (appointmentId: string) => Promise<boolean>;
}

function dateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export function AppointmentDayCalendar({
  appointments,
  onComplete,
  onCancel,
}: AppointmentDayCalendarProps) {
  const [day, setDay] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const ordered = [...appointments].sort(
    (a, b) => a.scheduledAt - b.scheduledAt,
  );
  const current = ordered.find((a) => a._id === selected);
  const filtered = ordered.filter(
    (a) => !day || dateKey(new Date(a.scheduledAt)) === day,
  );
  const [today] = useState(() => dateKey(new Date()));
  const base =
    day || (ordered.length ? dateKey(new Date(ordered[0].scheduledAt)) : today);
  function step(offset: number) {
    const date = new Date(base + "T12:00:00");
    date.setDate(date.getDate() + offset);
    setDay(dateKey(date));
  }
  async function change(action: "complete" | "cancel") {
    const handler = action === "complete" ? onComplete : onCancel;
    if (
      !handler ||
      !current ||
      !window.confirm(
        action === "complete"
          ? "Mark this consultation complete?"
          : "Cancel this consultation?",
      )
    )
      return;
    setBusy(true);
    try {
      if (await handler(current._id)) setSelected("");
      else setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="desk-panel">
      <div className="desk-menu-title flex-wrap">
        <div className="flex gap-2">
          <button
            className="desk-pill"
            aria-pressed={!day}
            onClick={() => setDay("")}
          >
            Agenda
          </button>
          <button
            className="desk-pill"
            aria-pressed={!!day}
            onClick={() => setDay(base)}
          >
            Day
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            className="desk-icon grid"
            aria-label="Previous day"
            onClick={() => step(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <input
            className="rounded-lg border border-marketing-line p-2"
            aria-label="Select day"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <button
            className="desk-icon grid"
            aria-label="Next day"
            onClick={() => step(1)}
          >
            <ChevronRight size={16} />
          </button>
          <button
            className="desk-text"
            onClick={() => setDay(dateKey(new Date()))}
          >
            Today
          </button>
        </div>
      </div>
      {!filtered.length && (
        <p className="p-6 text-marketing-muted">
          {day
            ? "No consultations for this day."
            : "No upcoming consultations."}
        </p>
      )}
      {filtered.map((a, i) => {
        const date = new Date(a.scheduledAt);
        return (
          <div key={a._id}>
            {(!i ||
              dateKey(new Date(filtered[i - 1].scheduledAt)) !==
                dateKey(date)) && (
              <h3 className="bg-marketing-sage px-5 py-3 text-sm font-semibold">
                {date.toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </h3>
            )}
            <button
              className="desk-line"
              onClick={() => {
                setSelected(a._id);
                setError(false);
              }}
            >
              <span className="max-w-24">
                <strong>
                  {date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </strong>
                <small>{a.durationMinutes} min</small>
              </span>
              <span className="flex-1">
                <strong className="capitalize">{a.requestType}</strong>
                <small>{a.staffName ?? a.requestSummary}</small>
              </span>
              <span className="desk-pill">
                {a.format === "online" ? (
                  <Video size={14} />
                ) : (
                  <MapPin size={14} />
                )}
                {a.format === "online" ? "Online" : "In person"}
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        );
      })}
      {current && (
        <Drawer close={() => setSelected("")} title="Consultation details">
          <p className="desk-kicker">{current.requestType}</p>
          <h2 className="mt-2 text-xl font-semibold">
            {current.requestSummary || "Scheduled consultation"}
          </h2>
          <dl className="desk-facts">
            <div>
              <dt>Start time</dt>
              <dd>{new Date(current.scheduledAt).toLocaleString()}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{current.durationMinutes} minutes</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>{current.format === "online" ? "Online" : "In person"}</dd>
            </div>
            {current.staffName && (
              <div>
                <dt>Practitioner</dt>
                <dd>{current.staffName}</dd>
              </div>
            )}
          </dl>
          <div className="my-6 flex flex-wrap items-center gap-4">
            {onComplete && (
              <button
                className="desk-action"
                disabled={busy}
                onClick={() => change("complete")}
              >
                Mark complete
              </button>
            )}
            {onCancel && (
              <button
                className="text-sm font-semibold text-marketing-alert"
                disabled={busy}
                onClick={() => change("cancel")}
              >
                Cancel visit
              </button>
            )}
          </div>
          {error && (
            <p role="alert">
              Unable to update the consultation. Please try again.
            </p>
          )}
        </Drawer>
      )}
    </section>
  );
}
