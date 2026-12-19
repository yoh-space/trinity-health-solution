"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { anyApi } from "convex/server";
import { useMutation, useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { Activity, CheckCircle2, ChevronRight, HeartPulse, ShieldCheck, Users } from "lucide-react";

type ProfileSummary = {
  id: string;
  kind: "self" | "dependent";
  displayName?: string;
  relationship?: string;
  birthDate?: string;
  authorizationStatus?: string;
  updatedAt: number;
};

type Measurement = {
  _id: string;
  recordedAt: number;
  heightCm: number;
  weightKg: number;
  source: string;
  reviewStatus?: string;
};

type Consent = {
  _id: string;
  purpose: "storage" | "opal" | "consultation";
  granted: boolean;
  recordedAt: number;
  version: string;
};

const purposeLabels: Record<Consent["purpose"], string> = {
  storage: "Save profile information",
  opal: "Use information with Ask Opal",
  consultation: "Share information with a practitioner",
};

export function ClientProfileDashboard() {
  const { user } = useUser();
  const profiles = useQuery(anyApi.dashboard.listProfiles, {}) as ProfileSummary[] | undefined;
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const activeId = selectedId ?? profiles?.[0]?.id;
  const overview = useQuery(
    anyApi.dashboard.getOverview,
    activeId ? { profileId: activeId } : "skip",
  ) as
    | {
        profile: ProfileSummary & { needsReview: boolean };
        latestMeasurement: Measurement | null;
        consents: Consent[];
        nextAction: string;
      }
    | undefined;
  const measurements = useQuery(
    anyApi.dashboard.listMeasurements,
    activeId ? { profileId: activeId } : "skip",
  ) as Measurement[] | undefined;
  const consents = useQuery(
    anyApi.dashboard.listConsents,
    activeId ? { profileId: activeId } : "skip",
  ) as Consent[] | undefined;
  const recordMeasurement = useMutation(anyApi.dashboard.recordMeasurement);
  const setConsent = useMutation(anyApi.dashboard.setConsent);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const selected = useMemo(
    () => profiles?.find((profile) => profile.id === activeId),
    [profiles, activeId],
  );
  const displayName = user?.firstName || user?.fullName || "there";

  const saveMeasurement = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeId) return;
    setSaving(true);
    setNotice("");
    try {
      await recordMeasurement({
        profileId: activeId,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
      });
      setHeightCm("");
      setWeightKg("");
      setNotice("Measurement saved for review.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this measurement.");
    } finally {
      setSaving(false);
    }
  };

  const changeConsent = async (purpose: Consent["purpose"], granted: boolean) => {
    if (!activeId) return;
    try {
      await setConsent({ profileId: activeId, purpose, granted, version: "dashboard-v1" });
      setNotice(granted ? "Permission saved." : "Future use of this permission is stopped.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update permission.");
    }
  };

  if (!profiles || !activeId || !selected) {
    return <main className="mx-auto max-w-5xl px-5 py-14 text-sm text-[#5d7364]">Loading your health profile…</main>;
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-5 py-8 text-[#163826] sm:py-12">
      <header className="rounded-3xl bg-[#155c32] p-6 text-white shadow-sm sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c9e8c8]">My health profile</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome, {displayName}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#e1eee3]">
          Review what Trinity knows, choose who needs care, and control how your information is used.
        </p>
      </header>

      <section className="rounded-3xl border border-[#dce8de] bg-white p-5 shadow-sm sm:p-7" aria-labelledby="person-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1c573e]">Selected person</p>
            <h2 id="person-heading" className="mt-1 text-2xl font-bold">Who needs care today?</h2>
          </div>
          <Link href="/portal" className="text-xs font-bold text-[#1c573e] hover:underline">Back to care space</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => {
            const active = profile.id === activeId;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setSelectedId(profile.id)}
                className={`rounded-2xl border p-4 text-left transition ${active ? "border-[#1c573e] bg-[#eef8f0] ring-1 ring-[#1c573e]" : "border-[#dce8de] hover:bg-[#f7fbf7]"}`}
                aria-pressed={active}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-bold"><Users size={16} className="text-[#1c573e]" />{profile.displayName || "My profile"}</span>
                  {active ? <CheckCircle2 size={17} className="text-[#1c573e]" /> : <ChevronRight size={17} className="text-[#76907d]" />}
                </span>
                <span className="mt-2 block text-xs text-[#5d7364]">{profile.relationship || "Self"}{profile.birthDate ? ` · Born ${profile.birthDate}` : ""}</span>
              </button>
            );
          })}
        </div>
      </section>

      {overview ? (
        <section className="grid gap-4 md:grid-cols-3">
          <article className="rounded-3xl border border-[#dce8de] bg-white p-5 shadow-sm md:col-span-2">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-[#eef8f0] p-3 text-[#1c573e]"><HeartPulse size={21} /></div>
              <div><p className="text-xs font-bold uppercase tracking-wider text-[#1c573e]">Next care action</p><p className="mt-2 text-lg font-bold">{overview.nextAction}</p></div>
            </div>
            <p className="mt-5 text-xs text-[#6b8070]">Last profile update: {new Date(overview.profile.updatedAt).toLocaleDateString()}</p>
          </article>
          <article className="rounded-3xl border border-[#dce8de] bg-[#f7fbf7] p-5">
            <Activity size={22} className="text-[#1c573e]" />
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#1c573e]">Latest measurement</p>
            <p className="mt-2 text-2xl font-extrabold">{overview.latestMeasurement ? `${overview.latestMeasurement.weightKg} kg` : "Not added"}</p>
            <p className="mt-1 text-xs text-[#6b8070]">{overview.latestMeasurement ? `${overview.latestMeasurement.heightCm} cm` : "Add one below when ready"}</p>
          </article>
        </section>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-3xl border border-[#dce8de] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-bold">Measurements</h2>
          <p className="mt-1 text-sm text-[#5d7364]">Add a new reading. Earlier readings remain in your history.</p>
          <form onSubmit={saveMeasurement} className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-[#2d4937]">Height (cm)<input required min="30" max="250" step="0.1" type="number" value={heightCm} onChange={(event) => setHeightCm(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#cbd8cb] px-3 py-2.5 text-sm font-normal" /></label>
            <label className="text-xs font-bold text-[#2d4937]">Weight (kg)<input required min="1" max="300" step="0.1" type="number" value={weightKg} onChange={(event) => setWeightKg(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#cbd8cb] px-3 py-2.5 text-sm font-normal" /></label>
            <button disabled={saving} className="rounded-xl bg-[#1c573e] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2">{saving ? "Saving…" : "Save measurement"}</button>
          </form>
          {notice ? <p className="mt-3 rounded-xl bg-[#eef8f0] p-3 text-xs text-[#1c573e]" role="status">{notice}</p> : null}
          <div className="mt-6 space-y-2">
            {(measurements || []).slice(0, 5).map((measurement) => <div key={measurement._id} className="flex items-center justify-between rounded-xl border border-[#edf3ec] px-3 py-2.5 text-xs"><span>{new Date(measurement.recordedAt).toLocaleDateString()}</span><span className="font-semibold">{measurement.heightCm} cm · {measurement.weightKg} kg</span><span className="text-[#6b8070]">{measurement.reviewStatus === "reviewed" ? "Reviewed" : "Reported"}</span></div>)}
            {measurements?.length === 0 ? <p className="text-xs text-[#6b8070]">No measurements saved yet.</p> : null}
          </div>
        </article>

        <article className="rounded-3xl border border-[#dce8de] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 text-[#1c573e]" size={22} /><div><h2 className="text-xl font-bold">Privacy and permissions</h2><p className="mt-1 text-sm text-[#5d7364]">You decide how future requests can use this profile.</p></div></div>
          <div className="mt-5 space-y-3">
            {(["storage", "opal", "consultation"] as const).map((purpose) => {
              const current = consents?.find((consent) => consent.purpose === purpose);
              return <div key={purpose} className="flex items-center justify-between gap-3 rounded-2xl border border-[#edf3ec] p-3"><div><p className="text-sm font-bold">{purposeLabels[purpose]}</p><p className="mt-1 text-[11px] text-[#6b8070]">{current?.granted ? "Allowed for future use" : "Not allowed"}</p></div><button type="button" onClick={() => void changeConsent(purpose, !current?.granted)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${current?.granted ? "bg-[#1c573e] text-white" : "border border-[#cbd8cb] text-[#365843]"}`}>{current?.granted ? "Turn off" : "Allow"}</button></div>;
            })}
          </div>
        </article>
      </section>
    </main>
  );
}
