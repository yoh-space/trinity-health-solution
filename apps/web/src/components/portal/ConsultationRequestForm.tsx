"use client";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { requestsHref } from "./portalRoutes";
import { requestSummary, validContact } from "./requestSummary";
import { ShareReview } from "../services/ServiceControls";
import { useReview } from "../../../../../packages/backend/lib/useService";

import Link from "next/link";
import { FormEvent, useState, useRef } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

export function ConsultationRequestForm({
  topic,
  person,
}: {
  person?: string;
  topic?: string;
}) {
  const { user, isLoaded } = useUser();
  const { t } = useMarketingLanguage();
  const { openSignIn } = useClerk();
  if (!isLoaded) return <p role="status">{t("Loading…", "በመጫን ላይ…")}</p>;
  if (!user)
    return (
      <button
        className="client-action"
        onClick={() =>
          openSignIn({
            fallbackRedirectUrl: window.location.href,
            signUpFallbackRedirectUrl: window.location.href,
          })
        }
      >
        {t("Sign in to request care", "ምክክር ለመጠየቅ ይግቡ")}
      </button>
    );
  return (
    <RequestForm
      key={JSON.stringify([user.id, topic, person])}
      person={person}
      topic={topic}
      email={user.primaryEmailAddress?.emailAddress ?? ""}
      phone={user.primaryPhoneNumber?.phoneNumber ?? ""}
    />
  );
}

const topics = [
  ["meal-planning", "Personalized meal planning", "ግላዊ የምግብ ዕቅድ"],
  ["family", "General family nutrition", "የቤተሰብ ሥነ ምግብ"],
  [
    "maternal",
    "Pregnancy and breastfeeding nutrition",
    "በእርግዝናና በጡት ማጥባት ወቅት የሚያስፈልግ አመጋገብ",
  ],
  [
    "infant-feeding",
    "Child and infant complementary feeding",
    "የሕፃናትና የልጆች ተጨማሪ ምግብ",
  ],
  ["wash", "Safe drinking water and home sanitation", "ንጹሕ የመጠጥ ውሃና የቤት ንጽህና"],
  ["chronic", "Chronic condition dietary support", "ለሥር የሰደደ ሕመም የአመጋገብ ምክር"],
] as const;

function RequestForm({
  topic,
  person,
  email,
  phone,
}: {
  topic?: string;
  person?: string;
  email: string;
  phone: string;
}) {
  const { t } = useMarketingLanguage();
  const create = useMutation(anyApi.careRequests.create);
  const [type, setType] = useState<"clinical" | "counselling">(
    topic === "meal-planning" ? "clinical" : "counselling",
  );
  const review = useReview(type, person);
  const [category, setCategory] = useState<string>(
    topics.find(([key]) => key === topic)?.[1] ?? topics[1][1],
  );
  const [method, setMethod] = useState<"phone" | "email">(
    phone ? "phone" : "email",
  );
  const [contacts, setContacts] = useState({ phone, email });
  const contact = contacts[method];
  const [touched, touch] = useState(false);
  const invalid = !validContact(method, contact);
  const field = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const { text, tooLong } = requestSummary(category, note);
  const [consent, agree] = useState(false);
  const [pending, sending] = useState(false);
  const [failed, fail] = useState(false);
  const [submitted, complete] = useState<string>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || review.busy || tooLong || !consent) return;
    fail(false);
    if (invalid) {
      touch(true);
      field.current?.focus();
      return;
    }
    sending(true);
    try {
      complete(
        await create({
          snapshot: review.snapshot,
          consent: true,
          requestType: type,
          contactMethod: method,
          contactDetails: contact.trim(),
          requestSummary: text,
        }),
      );
    } catch {
      fail(true);
    } finally {
      sending(false);
    }
  }
  if (submitted)
    return (
      <section className="max-w-2xl rounded-3xl bg-marketing-sage p-6 text-center sm:p-10">
        <CheckCircle2
          aria-hidden
          size={44}
          className="mx-auto text-marketing-primary"
        />
        <h1
          tabIndex={-1}
          ref={(node) => {
            node?.focus();
          }}
          className="mt-4 text-3xl font-bold"
        >
          {t("Request received", "ጥያቄዎ ደርሶናል")}
        </h1>
        <p className="my-5 text-marketing-muted">
          {t(
            "Trinity will review your request and contact you. Your appointment is only scheduled when the team confirms it.",
            "የትሪኒቲ ቡድን ጥያቄዎን ገምግሞ ያነጋግርዎታል። ቀጠሮዎ የሚያዘው ቡድኑ ሲያረጋግጥ ብቻ ነው።",
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="client-action" href={requestsHref("all", submitted)}>
            {t("Track my request", "ጥያቄዬን ልከታተል")}
          </Link>
          <Link className="client-action secondary" href="/portal">
            {t("Dashboard", "ዋና ገጽ")}
          </Link>
        </div>
      </section>
    );

  return (
    <div className="max-w-3xl text-marketing-forest">
      <Link
        className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-marketing-primary"
        href="/portal"
      >
        <ArrowLeft size={16} />
        {t("Back to dashboard", "ወደ ዋናው ገጽ ይመለሱ")}
      </Link>
      <form
        noValidate
        onSubmit={submit}
        aria-busy={pending}
        className="rounded-3xl border border-marketing-line bg-marketing-ivory p-4 sm:p-8"
      >
        <h1 className="text-3xl font-bold">{t("Request care", "ምክክር ይጠይቁ")}</h1>
        <p className="mt-2 text-sm text-marketing-muted">
          {t(
            "For emergencies, heavy bleeding or trouble breathing, contact emergency services or a health facility immediately.",
            "በድንገተኛ ሕመም፣ በከፍተኛ ደም መፍሰስ ወይም በአተነፋፈስ ችግር ጊዜ ወዲያውኑ የድንገተኛ አገልግሎት ወይም የጤና ተቋም ያነጋግሩ።",
          )}
        </p>
        <fieldset disabled={pending} className="mt-6 min-w-0 space-y-5">
          <legend className="mb-3 font-bold">
            {t("What do you need help with?", "በምን ጉዳይ ላይ እርዳታ ይፈልጋሉ?")}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["counselling", "clinical"] as const).map((track) => (
              <button
                key={track}
                type="button"
                disabled={review.busy}
                aria-pressed={track === type}
                className="rounded-2xl border border-marketing-line p-4 text-left aria-pressed:bg-marketing-sage aria-pressed:ring-2 aria-pressed:ring-marketing-primary"
                onClick={() => {
                  if (track !== type) {
                    review.approve(false);
                    setType(track);
                  }
                }}
              >
                <strong>
                  {track === "clinical"
                    ? t("Health question", "የጤና ጥያቄ")
                    : t("Food and family guidance", "የምግብና የቤተሰብ ምክር")}
                </strong>
                <span className="mt-1 block text-sm text-marketing-muted">
                  {track === "clinical"
                    ? t(
                        "General health, pregnancy care or safe water",
                        "አጠቃላይ ጤና፣ የእርግዝና እንክብካቤ ወይም ንጹሕ ውሃ",
                      )
                    : t(
                        "Meals, breastfeeding or child feeding",
                        "አመጋገብ፣ ጡት ማጥባት ወይም የልጆች አመጋገብ",
                      )}
                </span>
              </button>
            ))}
          </div>
          <label className="block min-w-0">
            {t("Topic", "ርዕስ")}
            <select
              className="client-field mt-2"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {topics.map(([key, en, am]) => (
                <option key={key} value={en}>
                  {t(en, am)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            {t("How can we help? (optional)", "እንዴት ልንረዳዎት? (አማራጭ)")}
            <textarea
              className="client-field mt-2"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={tooLong}
              aria-describedby="request-count"
            />
          </label>
          <p
            id="request-count"
            className="text-right text-sm text-marketing-muted"
          >
            {text.length}/500 {t("including topic", "ርዕሱን ጨምሮ")}{" "}
            {tooLong && (
              <strong role="alert">
                {t(
                  "Shorten your note before sending.",
                  "ከመላክዎ በፊት መልዕክቱን ያሳጥሩ።",
                )}
              </strong>
            )}
          </p>
          <ShareReview review={review} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              {t("Preferred contact", "የመገናኛ ምርጫ")}
              <select
                className="client-field mt-2"
                value={method}
                onChange={(e) => {
                  touch(false);
                  setMethod(e.target.value === "phone" ? "phone" : "email");
                }}
              >
                <option value="email">{t("Email", "ኢሜይል")}</option>
                <option value="phone">
                  {t("Call or SMS", "ጥሪ ወይም የጽሑፍ መልዕክት")}
                </option>
              </select>
            </label>
            <div>
              <label>
                {method === "phone"
                  ? t("Phone number", "ስልክ ቁጥር")
                  : t("Email address", "የኢሜይል አድራሻ")}
                <input
                  ref={field}
                  required
                  className="client-field mt-2"
                  type={method === "phone" ? "tel" : "email"}
                  autoComplete={method === "phone" ? "tel" : "email"}
                  value={contact}
                  onBlur={() => touch(true)}
                  onChange={(e) =>
                    setContacts({ ...contacts, [method]: e.target.value })
                  }
                  aria-invalid={touched && invalid}
                  aria-describedby={
                    touched && invalid ? "contact-error" : undefined
                  }
                />
              </label>
              {touched && invalid && (
                <p
                  id="contact-error"
                  role="alert"
                  className="mt-2 text-sm text-marketing-alert"
                >
                  {method === "phone"
                    ? t(
                        "Enter a phone number with 7 to 15 digits.",
                        "ከ7 እስከ 15 አሃዞች ያሉት ስልክ ቁጥር ያስገቡ።",
                      )
                    : t(
                        "Enter a valid email address.",
                        "ትክክለኛ የኢሜይል አድራሻ ያስገቡ።",
                      )}
                </p>
              )}
            </div>
          </div>
          <label className="flex items-start gap-3 rounded-2xl bg-marketing-sage p-4 text-sm">
            <input
              className="mt-1 size-4 shrink-0 accent-marketing-primary"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => agree(e.target.checked)}
            />
            {t(
              "I agree that Trinity health staff may contact me with verified public health guidance.",
              "የትሪኒቲ የጤና ባለሙያዎች የተረጋገጠ የሕዝብ ጤና ምክር ለመስጠት እንዲያነጋግሩኝ እስማማለሁ።",
            )}
          </label>
          {failed && (
            <p role="alert" className="client-feedback">
              {t(
                "We couldn't send your request. Your answers are still here. Review them and try again.",
                "ጥያቄዎን መላክ አልተቻለም። መልሶችዎ እዚህ አሉ። ይከልሱና እንደገና ይሞክሩ።",
              )}
            </p>
          )}
          <button
            className="client-action w-full"
            disabled={!consent || tooLong || pending || review.busy}
            type="submit"
          >
            {pending
              ? t("Sending…", "በመላክ ላይ…")
              : review.busy
                ? t("Saving answers…", "መልሶችን በማስቀመጥ ላይ…")
                : t("Send request", "ጥያቄ ይላኩ")}
          </button>
        </fieldset>
      </form>
    </div>
  );
}
