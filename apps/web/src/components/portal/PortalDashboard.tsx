"use client";
import { useLessons } from "../education/LessonSession";
import { useFamily } from "../../../../../packages/backend/lib/useCareDashboard";
import { ConsultationRequestForm } from "./ConsultationRequestForm";
import { portalTab } from "./portalRoutes";
import { fallbackEducation } from "@/lib/education";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  ArrowRight,
  ClipboardList,
  Calendar,
  Bookmark,
  PlusCircle,
  ShieldCheck,
  Phone,
  Mail,
  BookOpen,
} from "lucide-react";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";

interface CareRequestItem {
  _id: string;
  _creationTime: number;
  requestType: "clinical" | "counselling";
  contactMethod: "email" | "phone";
  contactDetails: string;
  requestSummary?: string;
  status: "submitted" | "inReview" | "contacted" | "closed";
  consentedAt: number;
  createdAt: number;
  updatedAt: number;
}

interface ClientAppointmentItem {
  _id: string;
  requestId: string;
  requestType: "clinical" | "counselling";
  requestSummary?: string;
  staffName: string;
  scheduledAt: number;
  durationMinutes: number;
  format: "online" | "inPerson";
  status: "scheduled";
}

interface PublishedEducationItem {
  _id: string;
  title: string;
  titleAm: string;
  category: string;
  readMinutes: number;
}

export function PortalDashboard() {
  const { user, isSignedIn, isLoaded } = useUser();
  const { openUserProfile, openSignIn } = useClerk();
  const { language, setLanguage, t } = useMarketingLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentTab = portalTab(searchParams.get("tab"));
  // Live Convex query for user's care requests
  const careRequests = useQuery(
    anyApi.careRequests.listMine,
    isSignedIn ? {} : "skip",
  ) as CareRequestItem[] | undefined;
  const { savedIds: saved, toggleSaved, loading, error } = useLessons();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const clientAppointments = useQuery(
    anyApi.appointments.listMyClientAppointments,
    isSignedIn ? { now } : "skip",
  ) as ClientAppointmentItem[] | undefined;
  const publishedEducation = useQuery(anyApi.education.listPublished, {}) as
    | PublishedEducationItem[]
    | undefined;

  const self = useFamily().people?.find((x) => x.kind === "self");
  const date = new Date(now - new Date(now).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const menu = useQuery(
    anyApi.dashboard.todaysMenu,
    self ? { profileId: self.id, date } : "skip",
  );
  // Status Filter for Requests Tab
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const selectedRequest = searchParams.get("request");
  const filteredRequests = useMemo(() => {
    if (!careRequests) return [];
    if (selectedRequest)
      return careRequests.filter((item) => item._id === selectedRequest);
    if (statusFilter === "all") return careRequests;
    return careRequests.filter((r) => r.status === statusFilter);
  }, [careRequests, statusFilter, selectedRequest]);

  const activeRequestCount = careRequests?.filter(
    (r) => r.status !== "closed",
  ).length;
  const nextAppointment = clientAppointments?.[0];

  // If user is NOT signed in: Show Welcoming Portal Landing View
  if (isLoaded && !isSignedIn) {
    return (
      <div className="py-6 sm:py-10">
        <section className="relative overflow-hidden rounded-3xl border border-[#dce6dc] bg-white p-8 sm:p-12 shadow-sm">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf4eb] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1c573e]">
              <ShieldCheck size={14} />
              {t("Verified Care Space", "የተረጋገጠ የተገልጋይ መድረክ")}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#163826] sm:text-5xl">
              {t(
                "Welcome to Trinity Client Portal",
                "እንኳን ወደ ትሪኒቲ የተገልጋይ ፖርታል በደህና መጡ",
              )}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#597161]">
              {t(
                "Sign in to track your family health inquiries, schedule clinical consultations with our community health team, and bookmark nutrition lessons.",
                "የቤተሰብ ጤና ጥያቄዎችን ለመከታተል፣ ከህክምና ቡድናችን ጋር የምክክር ቀጠሮ ለመያዝ እና የትምህርት ማስታወሻዎችን ለማስቀመጥ ይግቡ።",
              )}
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() =>
                  openSignIn({
                    fallbackRedirectUrl: "/portal",
                    signUpFallbackRedirectUrl: "/portal",
                  })
                }
                className="flex items-center gap-2.5 rounded-full bg-[#1c573e] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#154631] active:scale-95"
              >
                <span>
                  {t("Sign In to Access Care Space", "ይግቡና ፖርታልዎን ይክፈቱ")}
                </span>
                <ArrowRight size={16} />
              </button>

              <Link
                href="/learn"
                className="flex items-center gap-2 rounded-full border border-[#cbd8cb] bg-[#f8faf7] px-6 py-3.5 text-sm font-bold text-[#274935] transition hover:bg-white"
              >
                <BookOpen size={16} />
                <span>
                  {t("Explore Free Learning Library", "ትምህርቶችን በነፃ ይመልከቱ")}
                </span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const displayName = user?.firstName || user?.fullName || "there";

  return (
    <div className="space-y-8">
      {currentTab === "overview" && (
        <section className="space-y-5 rounded-3xl bg-marketing-sage p-6 text-marketing-ink">
          <h1 className="text-2xl font-bold">
            {t("Your care today", "የዛሬ እንክብካቤዎ")}
          </h1>
          {nextAppointment && (
            <Link
              className="block font-bold underline"
              href="/portal?tab=appointments"
            >
              {t("Next appointment", "ቀጣይ ቀጠሮ")} ·{" "}
              {new Date(nextAppointment.scheduledAt).toLocaleString()}
            </Link>
          )}
          {!!activeRequestCount && (
            <Link className="block underline" href="/portal?tab=requests">
              {t("Active care requests", "ንቁ ጥያቄዎች")} · {activeRequestCount}
            </Link>
          )}
          <div className="flex flex-wrap gap-3">
            <Link
              className="rounded-full bg-marketing-primary px-5 py-3 font-bold text-marketing-ivory"
              href={
                menu
                  ? "/nutrition/meal-plans?menu=" + menu.id
                  : "/nutrition/meal-plans"
              }
            >
              {menu
                ? t("Today's meals", "የዛሬ ምግቦች")
                : t("Plan meals", "ምግብ ያቅዱ")}
            </Link>
            <Link
              className="rounded-full bg-marketing-ivory px-5 py-3 font-bold"
              href="/ask-opal"
            >
              {t("Ask Opal", "ኦፓልን ይጠይቁ")}
            </Link>
            <Link
              className="rounded-full bg-marketing-ivory px-5 py-3 font-bold"
              href="/portal/consultations/new"
            >
              {t("Request care", "ምክክር ይጠይቁ")}
            </Link>
          </div>
          <Link className="inline-block underline" href="/portal?tab=saved">
            {t("Saved lessons", "የተቀመጡ ትምህርቶች")}
          </Link>
        </section>
      )}
      {/* --- TAB VIEW RENDERER --- */}

      {/* TAB 1: OVERVIEW */}
      {currentTab === "overview" && (
        <div className="space-y-8">
          {/* Active Request Live Banner */}
          {careRequests === undefined ? (
            <div className="rounded-3xl border border-[#dce8de] bg-white p-8 text-sm text-[#657a6b]">
              Loading care request history...
            </div>
          ) : careRequests.length > 0 ? (
            <div className="rounded-3xl border border-[#dce8de] bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-[#e8f0e8] pb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1c573e]">
                    Latest request
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-[#163826]">
                    {careRequests[0].requestType === "clinical"
                      ? "Health question"
                      : "Food and family guidance"}
                  </h3>
                </div>

                <StatusBadge status={careRequests[0].status} />
              </div>

              {/* Status Step Timeline */}
              <div className="my-6">
                <StatusTimeline status={careRequests[0].status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#edf3ec] text-xs text-[#5a7261]">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    {careRequests[0].contactMethod === "phone" ? (
                      <Phone size={13} className="text-[#1c573e]" />
                    ) : (
                      <Mail size={13} className="text-[#1c573e]" />
                    )}
                    <span>{careRequests[0].contactDetails}</span>
                  </span>
                  <span>•</span>
                  <span>
                    Submitted{" "}
                    {new Date(careRequests[0].createdAt).toLocaleDateString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    router.push("/portal?tab=requests");
                  }}
                  className="font-bold text-[#1c573e] hover:underline flex items-center gap-1"
                >
                  <span>View all care requests ({careRequests.length})</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ) : null}

          <div className="rounded-3xl border border-[#dce8de] bg-white p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#e8f0e8] pb-4">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-[#1c573e]" />
                <h3 className="text-sm font-bold text-[#163826]">
                  Published Learning Notes
                </h3>
              </div>
              <Link
                href="/learn"
                className="text-xs font-bold text-[#1c573e] hover:underline"
              >
                Browse library
              </Link>
            </div>

            {publishedEducation === undefined ? (
              <p className="mt-4 text-sm text-[#657a6b]">
                Loading published notes...
              </p>
            ) : publishedEducation.length > 0 ? (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {publishedEducation.slice(0, 3).map((item) => (
                  <Link
                    key={item._id}
                    href={"/learn/" + item._id}
                    className="rounded-xl border border-[#e5ede4] bg-[#fbfdfa] p-4 transition hover:border-[#1c573e]"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1c573e]">
                      {item.category}
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-[#163826]">
                      {language === "am" ? item.titleAm : item.title}
                    </h4>
                    <p className="mt-2 text-xs text-[#718776]">
                      {item.readMinutes} min read
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#657a6b]">
                No published learning notes are available.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY CARE REQUESTS */}
      {currentTab === "requests" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center">
            {/* Status Filter Pills */}
            <div className="flex flex-wrap gap-1.5 rounded-full border border-[#cbd8cb] bg-white p-1 text-xs font-bold">
              {["all", "submitted", "inReview", "contacted", "closed"].map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setStatusFilter(status);
                      if (selectedRequest)
                        router.replace("/portal?tab=requests");
                    }}
                    className={`rounded-full px-3.5 py-1.5 transition capitalize ${
                      statusFilter === status
                        ? "bg-[#1c573e] text-white shadow-2xs"
                        : "text-[#5e7464] hover:text-[#163826]"
                    }`}
                  >
                    {status === "all"
                      ? "All Requests"
                      : status === "inReview"
                        ? "In Review"
                        : status}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                router.push("/portal/consultations/new");
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1c573e] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#154631] transition"
            >
              <PlusCircle size={14} />
              <span>Request care</span>
            </button>
          </div>

          {selectedRequest && (
            <Link className="underline" href="/portal?tab=requests">
              {t("All care requests", "ሁሉም ጥያቄዎች")}
            </Link>
          )}
          {!careRequests ? (
            <p role="status">Loading…</p>
          ) : selectedRequest && !filteredRequests.length ? (
            <p role="status">Request unavailable.</p>
          ) : filteredRequests.length > 0 ? (
            <div className="grid gap-4">
              {filteredRequests.map((req) => (
                <div
                  key={req._id}
                  className="rounded-2xl border border-[#dce6dc] bg-white p-5 sm:p-6 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-3 sm:items-center border-b border-[#eef3ee] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#1c573e] uppercase tracking-wider">
                          {req.requestType === "clinical"
                            ? "Health question"
                            : "Food and family guidance"}
                        </span>
                        <span className="text-[#cbd6cc]">•</span>
                        <span className="text-xs text-[#6e8574]">
                          {new Date(req.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className="mt-1 text-base font-bold text-[#163826]">
                        {req.requestSummary || "Care request"}
                      </h4>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5e7464]">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5 font-medium">
                        {req.contactMethod === "phone" ? (
                          <Phone size={13} />
                        ) : (
                          <Mail size={13} />
                        )}
                        <span>Contact: {req.contactDetails}</span>
                      </span>
                      <span>•</span>
                      <span>Your permission is recorded</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#ccd9cc] bg-white p-12 text-center">
              <ClipboardList size={36} className="mx-auto text-[#799080]" />
              <h3 className="mt-3 text-lg font-bold text-[#163826]">
                No care requests found
              </h3>
              <p className="mt-1 text-xs text-[#657a6b] max-w-sm mx-auto">
                {statusFilter === "all"
                  ? "You have not submitted any health or nutrition requests yet."
                  : `There are no requests with status "${statusFilter}".`}
              </p>
              <button
                type="button"
                onClick={() => {
                  router.push("/portal/consultations/new");
                }}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#1c573e] px-5 py-2.5 text-xs font-bold text-white shadow-xs"
              >
                <PlusCircle size={14} />
                <span>Request care</span>
              </button>
            </div>
          )}
        </div>
      )}

      {currentTab === "new-request" && (
        <ConsultationRequestForm
          person={searchParams.get("person") ?? undefined}
          topic={searchParams.get("topic") ?? undefined}
        />
      )}
      {/* TAB 4: APPOINTMENTS */}
      {currentTab === "appointments" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#dce8de] bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#e2eae1] pb-4">
              <div>
                <h3 className="text-xl font-bold text-[#163826]">
                  Upcoming appointments
                </h3>
                <p className="text-xs text-[#627768] mt-0.5">
                  Your scheduled visits with the care team.
                </p>
              </div>
              {clientAppointments !== undefined && (
                <span className="rounded-full bg-[#eaf4eb] px-3 py-1 text-xs font-bold text-[#1c573e]">
                  {clientAppointments.length} upcoming
                </span>
              )}
            </div>

            {clientAppointments === undefined ? (
              <p className="mt-6 text-sm text-[#657a6b]">
                Loading appointments...
              </p>
            ) : clientAppointments.length > 0 ? (
              <div className="mt-6 space-y-4">
                {clientAppointments.map((appointment) => {
                  const date = new Date(appointment.scheduledAt);
                  return (
                    <article
                      key={appointment._id}
                      className="rounded-2xl border border-[#cbe0ce] bg-[#f5faf6] p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-3.5">
                          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1c573e] text-white">
                            <Calendar size={20} />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1c573e]">
                              {appointment.format === "online"
                                ? "Online consultation"
                                : "In-person consultation"}
                            </span>
                            <h4 className="text-base font-bold text-[#163826]">
                              {appointment.requestSummary ||
                                `${appointment.requestType === "clinical" ? "Clinical" : "Counselling"} care request`}
                            </h4>
                            <p className="mt-0.5 text-xs text-[#5d7364]">
                              {date.toLocaleDateString(undefined, {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                              })}{" "}
                              at{" "}
                              {date.toLocaleTimeString(undefined, {
                                hour: "numeric",
                                timeZoneName: "short",
                                minute: "2-digit",
                              })}{" "}
                              · {appointment.staffName}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                          Scheduled · {appointment.durationMinutes} min
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 rounded-2xl border border-dashed border-[#ccd9cc] p-8 text-center text-sm text-[#657a6b]">
                No upcoming appointments.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: LEARNING NOTES */}
      {currentTab === "saved" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#dce8de] bg-white p-6 sm:p-8 shadow-xs">
            <div className="border-b border-[#e2eae1] pb-4 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-[#163826]">
                  Saved lessons
                </h3>
                <p className="text-xs text-[#627768] mt-0.5">
                  {error
                    ? "Could not update saved lessons. Try again."
                    : t("Saved to your account", "በመለያዎ ተቀምጧል")}
                </p>
              </div>
              <Link
                href="/learn"
                className="text-xs font-bold text-[#1c573e] hover:underline"
              >
                Explore More Notes
              </Link>
            </div>

            {loading ? (
              "Loading…"
            ) : saved.length ? (
              saved.map((id) => {
                const lesson =
                  publishedEducation?.find((item) => item._id === id) ??
                  fallbackEducation.find((item) => item._id === id);
                return (
                  <div key={id} className="flex justify-between gap-4 py-4">
                    {publishedEducation === undefined ? (
                      "Loading…"
                    ) : lesson ? (
                      <Link className="underline" href={"/learn/" + id}>
                        {language === "am"
                          ? lesson.titleAm || lesson.title
                          : lesson.title}
                      </Link>
                    ) : (
                      "Lesson unavailable"
                    )}
                    <button onClick={() => void toggleSaved(id)}>
                      {t("Remove", "አስወግድ")}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="mt-6 text-center">
                <Bookmark size={28} className="mx-auto text-[#799080]" />
                <p className="mt-3 text-sm text-[#657a6b]">
                  No saved learning notes are available.
                </p>
                <Link
                  href="/learn"
                  className="mt-3 inline-block text-xs font-bold text-[#1c573e] hover:underline"
                >
                  Browse the learning library
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PROFILE & PREFERENCES */}
      {currentTab === "profile" && (
        <div className="max-w-2xl space-y-6">
          <div className="rounded-3xl border border-[#dce8de] bg-white p-6 sm:p-8 shadow-xs">
            <div className="border-b border-[#e2eae1] pb-4">
              <h3 className="text-xl font-bold text-[#163826]">
                My details and preferences
              </h3>
              <p className="text-xs text-[#627768] mt-0.5">
                Update your personal details and language.
              </p>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-center gap-4">
                {user?.imageUrl ? (
                  <img
                    src={user.imageUrl}
                    alt={displayName}
                    className="size-16 rounded-full object-cover ring-2 ring-[#1c573e]/20"
                  />
                ) : (
                  <div className="grid size-16 place-items-center rounded-full bg-[#1c573e] text-2xl font-bold text-white shadow-xs">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="text-lg font-bold text-[#163826]">
                    {displayName}
                  </h4>
                  <p className="text-xs text-[#64796a]">
                    {user?.primaryEmailAddress?.emailAddress ||
                      "Verified Client Account"}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-[#e8f2e7] px-2.5 py-0.5 text-[10px] font-bold text-[#1c573e]">
                    Active Member
                  </span>
                </div>
              </div>

              {/* Language Preference */}
              <div className="pt-4 border-t border-[#edf2ec]">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2e4737] mb-2">
                  Display & Content Language
                </label>
                <div className="flex rounded-full border border-[#cbd8cb] bg-white p-1 text-xs font-bold w-fit">
                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      language === "en"
                        ? "bg-[#1c573e] text-white shadow-2xs"
                        : "text-[#5e7464]"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage("am")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      language === "am"
                        ? "bg-[#1c573e] text-white shadow-2xs"
                        : "text-[#5e7464]"
                    }`}
                  >
                    አማርኛ (Amharic)
                  </button>
                </div>
              </div>

              {/* Account Security & Passwords */}
              <div className="pt-4 border-t border-[#edf2ec] flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-[#163826]">
                    Account Security & Connected Methods
                  </h5>
                  <p className="text-[11px] text-[#6d8272]">
                    Manage your sign-in methods, phone number, and active
                    sessions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openUserProfile()}
                  className="rounded-full border border-[#cbd8cb] bg-white px-4 py-2 text-xs font-bold text-[#1c573e] hover:bg-[#f2f7f1]"
                >
                  Manage Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function StatusBadge({ status }: { status: CareRequestItem["status"] }) {
  const configs = {
    submitted: {
      label: "Submitted",
      bg: "bg-[#fff6e6] text-[#8f5a14] border-amber-200",
    },
    inReview: {
      label: "Under Review",
      bg: "bg-[#ebf4ff] text-[#1b5b99] border-blue-200",
    },
    contacted: {
      label: "In Progress / Contacted",
      bg: "bg-[#e8f7ec] text-[#1b6b38] border-emerald-200",
    },
    closed: {
      label: "Completed",
      bg: "bg-[#f1f3f1] text-[#546b5a] border-slate-200",
    },
  };

  const current = configs[status] || configs.submitted;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${current.bg}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      <span>{current.label}</span>
    </span>
  );
}

function StatusTimeline({ status }: { status: CareRequestItem["status"] }) {
  const steps = [
    { key: "submitted", label: "Request Submitted" },
    { key: "inReview", label: "Under Clinical Review" },
    { key: "contacted", label: "Staff Contacted" },
    { key: "closed", label: "Guidance Complete" },
  ];

  const statusIndex = steps.findIndex((s) => s.key === status);
  const activeIdx = statusIndex >= 0 ? statusIndex : 0;

  return (
    <div className="grid grid-cols-4 gap-2 pt-2">
      {steps.map((step, idx) => {
        const isDone = idx <= activeIdx;
        const isCurrent = idx === activeIdx;

        return (
          <div key={step.key} className="text-center">
            <div
              className={`h-2 rounded-full mb-2 transition-all ${
                isDone ? "bg-[#1c573e]" : "bg-[#e4ece4]"
              } ${isCurrent ? "ring-2 ring-[#1c573e]/20" : ""}`}
            />
            <span
              className={`text-[10px] sm:text-xs font-bold leading-tight block ${
                isDone ? "text-[#163826]" : "text-[#8d9e91]"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
