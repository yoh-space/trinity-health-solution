"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { AppointmentDayCalendar } from "@/components/appointments/AppointmentDayCalendar";

export interface AppointmentItem {
  _id: string;
  requestId: string;
  requestType: "clinical" | "counselling";
  staffName: string;
  scheduledAt: number;
  durationMinutes: number;
  format: "online" | "inPerson";
  status?: "scheduled" | "completed" | "cancelled";
}

export function AdminAppointments({
  appointments,
}: {
  appointments: AppointmentItem[];
}) {
  const updateAppointmentStatus = useMutation(
    anyApi.appointments.updateAppointmentStatus,
  );
  const [feedback, setFeedback] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);

  function notify(text: string, error = false) {
    setFeedback({ text, error });
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleStatusChange(
    appointmentId: string,
    status: "completed" | "cancelled",
  ) {
    try {
      await updateAppointmentStatus({
        appointmentId: appointmentId as any,
        status,
      });
      notify(`Consultation ${status}.`);
      return true;
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update session.",
        true,
      );
      return false;
    }
  }

  return (
    <section>
      <h1>Consultations</h1>
      <p className="mt-2 text-sm text-marketing-muted">
        Next 10 scheduled visits across the team.
      </p>
      {feedback && (
        <p role="status" className="mt-4">
          {feedback.text}
        </p>
      )}
      <AppointmentDayCalendar
        appointments={appointments}
        onComplete={(id) => handleStatusChange(id, "completed")}
        onCancel={(id) => handleStatusChange(id, "cancelled")}
      />
    </section>
  );
}
