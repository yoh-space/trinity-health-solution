"use client";
import { requestSummary } from "./requestSummary";
import { ShareReview } from "../services/ServiceControls";
import { useReview } from "../../../../../packages/backend/lib/useService";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";

export function ConsultationRequestForm({
  topic,
  person,
}: {
  person?: string;
  topic?: string;
}) {
  const { user, isSignedIn } = useUser();
  const { openSignIn } = useClerk();
  const createCareRequest = useMutation(anyApi.careRequests.create);

  const [submitted, setSubmitted] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mealPlanning = topic === "meal-planning";
  const [type, setType] = useState<"counselling" | "clinical">(
    mealPlanning ? "clinical" : "counselling",
  );
  const review = useReview(type, person);
  const [category, setCategory] = useState(
    mealPlanning
      ? "Personalized meal planning"
      : topic === "maternal"
        ? "Pregnancy and breastfeeding nutrition"
        : topic === "wash"
          ? "Safe drinking water and home sanitation"
          : "General family nutrition",
  );
  const [contactMethod, setContactMethod] = useState<"phone" | "email">(
    user?.primaryPhoneNumber ? "phone" : "email",
  );
  const [contactDetails, setContactDetails] = useState(
    user?.primaryPhoneNumber?.phoneNumber ||
      user?.primaryEmailAddress?.emailAddress ||
      "",
  );
  const [note, setNote] = useState("");
  const { text: summary, tooLong } = requestSummary(category, note);
  const [consent, setConsent] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isSignedIn) {
      openSignIn({
        fallbackRedirectUrl: window.location.href,
        signUpFallbackRedirectUrl: window.location.href,
      });
      return;
    }
    if (!consent || submitting || tooLong) return;
    if (!contactDetails.trim()) {
      setError("Please provide a valid contact phone number or email address.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const id=await createCareRequest({
        snapshot: review.snapshot,
        consent: true,
        requestType: type,
        contactMethod,
        contactDetails: contactDetails.trim(),
        ...(summary ? { requestSummary: summary } : {}),
      });
      setSubmitted(id);
    } catch (err: any) {
      setError(
        err?.message ||
          "Failed to submit request. Please check your information.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section className="max-w-2xl rounded-3xl border border-marketing-line bg-marketing-sage p-8 text-center sm:p-10 shadow-xs">
        <CheckCircle2 size={44} className="mx-auto text-marketing-primary" />
        <span className="mt-4 inline-block text-xs font-bold uppercase tracking-[0.18em] text-marketing-primary">
          REQUEST RECEIVED
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-marketing-forest">
          A little support is on its way.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-marketing-muted max-w-md mx-auto">
          Your request was sent to Trinity for review. An appointment is only
          scheduled once the team confirms it.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={"/portal?tab=requests&request="+encodeURIComponent(submitted)}
            className="rounded-full bg-marketing-primary px-6 py-3 text-xs font-bold text-white shadow-xs hover:bg-marketing-forest transition"
          >
            Track in My Requests
          </Link>
          <Link
            href="/portal"
            className="rounded-full border border-marketing-line bg-white px-6 py-3 text-xs font-bold text-marketing-primary hover:bg-marketing-sage transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link
        href="/portal"
        className="text-xs font-bold text-marketing-primary hover:underline inline-flex items-center gap-1.5 mb-6"
      >
        <ArrowLeft size={14} />
        <span>Back to Portal Overview</span>
      </Link>

      <form
        onSubmit={submit}
        className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-8 shadow-xs"
      >
        <div className="border-b border-marketing-line pb-5">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-marketing-primary">
            CARE REQUEST
          </span>
          <h1 className="mt-1.5 text-3xl font-extrabold text-marketing-forest">
            What health guidance would be useful?
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-marketing-muted">
            Choose what you need help with. Our care team will contact you to
            assist you.
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {/* Consultation Track */}
        <div className="mt-6">
          <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-2">
            What do you need help with?
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                review.approve(false);
                setType("counselling");
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                type === "counselling"
                  ? "border-marketing-line bg-marketing-sage text-marketing-primary ring-1 ring-marketing-primary"
                  : "border-marketing-line bg-white text-marketing-muted hover:bg-marketing-sage"
              }`}
            >
              <p className="text-xs font-bold">Food and family guidance</p>
              <p className="text-[11px] text-marketing-muted mt-0.5">
                Meals, pregnancy, breastfeeding, and child feeding
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                review.approve(false);
                setType("clinical");
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                type === "clinical"
                  ? "border-marketing-line bg-marketing-sage text-marketing-primary ring-1 ring-marketing-primary"
                  : "border-marketing-line bg-white text-marketing-muted hover:bg-marketing-sage"
              }`}
            >
              <p className="text-xs font-bold">Health question</p>
              <p className="text-[11px] text-marketing-muted mt-0.5">
                General health, pregnancy care, or safe water
              </p>
            </button>
          </div>
        </div>

        {/* Primary Topic */}
        <div className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-1.5">
            Primary Topic
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full rounded-xl border border-marketing-line bg-white px-3.5 py-2.5 text-xs font-semibold text-marketing-forest outline-none focus:border-marketing-line"
          >
            <option>Personalized meal planning</option>
            <option>General family nutrition</option>
            <option>Pregnancy and breastfeeding nutrition</option>
            <option>Child and infant complementary feeding</option>
            <option>Safe drinking water and home sanitation</option>
            <option>Chronic condition dietary support</option>
          </select>
        </div>

        {/* Contact Method & Details */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-1.5">
              Preferred Contact Channel
            </label>
            <select
              value={contactMethod}
              onChange={(event) =>
                setContactMethod(event.target.value as "phone" | "email")
              }
              className="w-full rounded-xl border border-marketing-line bg-white px-3.5 py-2.5 text-xs font-semibold text-marketing-forest outline-none focus:border-marketing-line"
            >
              <option value="phone">Phone Call / SMS</option>
              <option value="email">Email</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-1.5">
              {contactMethod === "phone" ? "Phone Number" : "Email Address"}
            </label>
            <input
              type={contactMethod === "phone" ? "tel" : "email"}
              value={contactDetails}
              onChange={(event) => setContactDetails(event.target.value)}
              placeholder={
                contactMethod === "phone"
                  ? "Your phone number"
                  : "Your email address"
              }
              required
              className="w-full rounded-xl border border-marketing-line bg-white px-3.5 py-2.5 text-xs text-marketing-forest outline-none focus:border-marketing-line"
            />
          </div>
        </div>

        {/* Note Area */}
        <div className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-1.5">
            Brief General Note (Optional)
          </label>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-invalid={tooLong}
            rows={3}
            placeholder="Briefly describe the support you need..."
            className="w-full rounded-xl border border-marketing-line bg-white p-3 text-xs text-marketing-forest outline-none focus:border-marketing-line placeholder:text-marketing-muted"
          />
          <p className="mt-1 text-right text-[10px] text-marketing-muted">
            {summary.length}/500 including topic{" "}
            {tooLong && (
              <strong role="alert">Shorten your note before sending.</strong>
            )}
          </p>
        </div>

        <ShareReview review={review} />
        {/* Notice & Consent */}
        <div className="mt-5 rounded-2xl border border-marketing-line bg-marketing-sage p-4 text-xs text-marketing-muted space-y-2">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
              className="mt-0.5 rounded border-marketing-line text-marketing-primary focus:ring-marketing-primary"
            />
            <span className="text-[11px] leading-relaxed">
              I consent to Trinity health staff contacting me with verified
              public health educational guidance.
            </span>
          </label>
          <p className="text-[10px] text-marketing-muted border-t border-marketing-line pt-2">
            Notice: For emergencies, acute bleeding, or breathing difficulty,
            contact your local emergency service or health facility immediately.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting || !consent || tooLong}
          className="client-action mt-6 w-full"
        >
          <PlusCircle size={15} />
          <span>{submitting ? "Submitting..." : "Submit Care Request"}</span>
        </button>
      </form>
    </div>
  );
}
