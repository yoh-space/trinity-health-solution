"use client";
import { ClientDialog } from "../common/ClientDialog";
import { useLessons } from "../education/LessonSession";
import { useFamily } from "../../../../../packages/backend/lib/useCareDashboard";
import { ConsultationRequestForm } from "./ConsultationRequestForm";
import {
  portalTab,
  requestStatuses,
  requestFilter,
  requestsHref,
  type RequestStatus,
} from "./portalRoutes";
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
  status: RequestStatus;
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
  const statusFilter = requestFilter(searchParams.get("status"));
  const listHref = requestsHref(statusFilter);
  const labels = useRequestLabels();
  const locale = language === "am" ? "am-ET" : "en-ET";

  const selectedRequest = searchParams.get("request");
  const filteredRequests = useMemo(() => {
    if (!careRequests) return [];
    if (statusFilter === "all") return careRequests;
    return careRequests.filter((r) => r.status === statusFilter);
  }, [careRequests, statusFilter]);
  const detail = careRequests?.find((item) => item._id === selectedRequest);
  const requestTitle = t("Care request", "የእንክብካቤ ጥያቄ");

  const activeRequestCount = careRequests?.filter(
    (r) => r.status !== "closed",
  ).length;
  const nextAppointment = clientAppointments?.[0];

  // If user is NOT signed in: Show Welcoming Portal Landing View
  if (isLoaded && !isSignedIn) {
    return (
      <div className="py-6 sm:py-10">
        <section className="relative overflow-hidden rounded-3xl border border-marketing-line bg-white p-8 sm:p-12 shadow-sm">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-marketing-sage px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-marketing-primary">
              <ShieldCheck size={14} />
              {t("Verified Care Space", "የተረጋገጠ የተገልጋይ መድረክ")}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-marketing-forest sm:text-5xl">
              {t(
                "Welcome to Trinity Client Portal",
                "እንኳን ወደ ትሪኒቲ የተገልጋይ ፖርታል በደህና መጡ",
              )}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-marketing-muted">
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
                className="flex items-center gap-2.5 rounded-full bg-marketing-primary px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-marketing-forest active:scale-95"
              >
                <span>
                  {t("Sign In to Access Care Space", "ይግቡና ፖርታልዎን ይክፈቱ")}
                </span>
                <ArrowRight size={16} />
              </button>

              <Link
                href="/learn"
                className="flex items-center gap-2 rounded-full border border-marketing-line bg-marketing-sage px-6 py-3.5 text-sm font-bold text-marketing-muted transition hover:bg-white"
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
              {new Date(nextAppointment.scheduledAt).toLocaleString(locale)}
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
            <div className="rounded-3xl border border-marketing-line bg-white p-8 text-sm text-marketing-muted">
              {t("Loading care request history...", "የጥያቄዎች ታሪክ በመጫን ላይ…")}
            </div>
          ) : careRequests.length > 0 ? (
            <div className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-marketing-line pb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-marketing-primary">
                    {t("Latest request", "የቅርብ ጊዜ ጥያቄ")}
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-marketing-forest">
                    {careRequests[0].requestType === "clinical"
                      ? t("Health question", "የጤና ጥያቄ")
                      : t("Food and family guidance", "የምግብና የቤተሰብ ምክር")}
                  </h3>
                </div>

                <StatusBadge status={careRequests[0].status} />
              </div>

              {/* Status Step Timeline */}
              <div className="my-6">
                <StatusTimeline status={careRequests[0].status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-marketing-line text-xs text-marketing-muted">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    {careRequests[0].contactMethod === "phone" ? (
                      <Phone size={13} className="text-marketing-primary" />
                    ) : (
                      <Mail size={13} className="text-marketing-primary" />
                    )}
                    <span>{careRequests[0].contactDetails}</span>
                  </span>
                  <span>•</span>
                  <span>
                    {t("Submitted", "የገባበት ቀን")}{" "}
                    {new Date(careRequests[0].createdAt).toLocaleDateString(
                      locale,
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    router.push("/portal?tab=requests");
                  }}
                  className="font-bold text-marketing-primary hover:underline flex items-center gap-1"
                >
                  <span>
                    {t("View all care requests", "ሁሉንም ጥያቄዎች ይመልከቱ")} (
                    {careRequests.length})
                  </span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ) : null}

          <div className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between border-b border-marketing-line pb-4">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-marketing-primary" />
                <h3 className="text-sm font-bold text-marketing-forest">
                  {t("Published Learning Notes", "የታተሙ ትምህርቶች")}
                </h3>
              </div>
              <Link
                href="/learn"
                className="text-xs font-bold text-marketing-primary hover:underline"
              >
                {t("Browse library", "ትምህርቶችን ይመልከቱ")}
              </Link>
            </div>

            {publishedEducation === undefined ? (
              <p className="mt-4 text-sm text-marketing-muted">
                {t("Loading published notes...", "ትምህርቶችን በመጫን ላይ…")}
              </p>
            ) : publishedEducation.length > 0 ? (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {publishedEducation.slice(0, 3).map((item) => (
                  <Link
                    key={item._id}
                    href={"/learn/" + item._id}
                    className="rounded-xl border border-marketing-line bg-marketing-sage p-4 transition hover:border-marketing-line"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-marketing-primary">
                      {item.category}
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-marketing-forest">
                      {language === "am"
                        ? item.titleAm || item.title
                        : item.title}
                    </h4>
                    <p className="mt-2 text-xs text-marketing-muted">
                      {item.readMinutes} {t("min read", "ደቂቃ ንባብ")}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-marketing-muted">
                {t(
                  "No published learning notes are available.",
                  "የታተመ ትምህርት የለም።",
                )}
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
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-marketing-line bg-white p-1 text-xs font-bold">
              {(["all", ...requestStatuses] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={statusFilter === status}
                  onClick={() =>
                    router.replace(requestsHref(status), { scroll: false })
                  }
                  className={`rounded-full px-3.5 min-h-11 transition ${
                    statusFilter === status
                      ? "bg-marketing-primary text-white shadow-2xs"
                      : "text-marketing-muted hover:text-marketing-forest"
                  }`}
                >
                  {status === "all"
                    ? t("All requests", "ሁሉም ጥያቄዎች")
                    : labels[status]}{" "}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                router.push("/portal/consultations/new");
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-marketing-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-marketing-forest transition"
            >
              <PlusCircle size={14} />
              <span>{t("Request care", "ምክክር ይጠይቁ")}</span>
            </button>
          </div>

          {detail && (
            <ClientDialog
              drawer
              label={requestTitle}
              onClose={() => router.replace(listHref, { scroll: false })}
            >
              <section className="space-y-6 p-5 sm:p-7 [overflow-wrap:anywhere]">
                <header className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-marketing-forest">
                    {requestTitle}
                  </h2>
                  <button
                    className="client-action secondary"
                    onClick={() => router.replace(listHref, { scroll: false })}
                  >
                    {t("Close", "ዝጋ")}
                  </button>
                </header>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge status={detail.status} />
                  <span className="text-sm text-marketing-muted">
                    {new Date(detail.createdAt).toLocaleDateString(locale)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">
                  {detail.requestSummary || requestTitle}
                </p>
                <StatusTimeline status={detail.status} />
                <div className="rounded-2xl bg-marketing-sage p-4">
                  <h3 className="font-bold">
                    {t("Preferred contact", "የመረጡት መገናኛ")}
                  </h3>
                  <p className="mt-2 flex items-center gap-2">
                    {detail.contactMethod === "phone" ? (
                      <Phone size={16} />
                    ) : (
                      <Mail size={16} />
                    )}
                    <span>{detail.contactDetails}</span>
                  </p>
                </div>
              </section>
            </ClientDialog>
          )}
          {!careRequests ? (
            <p role="status">{t("Loading…", "በመጫን ላይ…")}</p>
          ) : selectedRequest && !detail ? (
            <p role="status">
              {t("Request unavailable.", "ጥያቄው አልተገኘም።")}{" "}
              <Link className="underline" href="/portal?tab=requests">
                {t("All care requests", "ሁሉም ጥያቄዎች")}
              </Link>
            </p>
          ) : filteredRequests.length > 0 ? (
            <div className="grid gap-4">
              {filteredRequests.map((req) => (
                <div
                  key={req._id}
                  className="rounded-2xl border border-marketing-line bg-white p-5 sm:p-6 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-3 sm:items-center border-b border-marketing-line pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-marketing-primary uppercase tracking-wider">
                          {req.requestType === "clinical"
                            ? t("Health question", "የጤና ጥያቄ")
                            : t("Food and family guidance", "የምግብና የቤተሰብ ምክር")}
                        </span>
                        <span className="text-marketing-muted">•</span>
                        <span className="text-xs text-marketing-muted">
                          {new Date(req.createdAt).toLocaleDateString(locale)}
                        </span>
                      </div>
                      <h4 className="mt-1 line-clamp-2 text-base font-bold text-marketing-forest [overflow-wrap:anywhere]">
                        {req.requestSummary || requestTitle}
                      </h4>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>

                  <Link
                    className="client-action secondary mt-4"
                    scroll={false}
                    href={requestsHref(statusFilter, req._id)}
                  >
                    {t("View details", "ዝርዝር ይመልከቱ")}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-marketing-line bg-white p-12 text-center">
              <ClipboardList
                size={36}
                className="mx-auto text-marketing-muted"
              />
              <h3 className="mt-3 text-lg font-bold text-marketing-forest">
                {t("No care requests found", "ምንም ጥያቄ አልተገኘም")}
              </h3>
              <p className="mt-1 text-xs text-marketing-muted max-w-sm mx-auto">
                {statusFilter === "all"
                  ? t(
                      "You have not submitted any health or nutrition requests yet.",
                      "እስካሁን የጤና ወይም የሥነ ምግብ ጥያቄ አላቀረቡም።",
                    )
                  : t(
                      "No requests match this filter.",
                      "በዚህ ማጣሪያ የተገኘ ጥያቄ የለም።",
                    )}
              </p>
              <button
                type="button"
                onClick={() => {
                  router.push("/portal/consultations/new");
                }}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-marketing-primary px-5 py-2.5 text-xs font-bold text-white shadow-xs"
              >
                <PlusCircle size={14} />
                <span>{t("Request care", "ምክክር ይጠይቁ")}</span>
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
          <div className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between border-b border-marketing-line pb-4">
              <div>
                <h3 className="text-xl font-bold text-marketing-forest">
                  {t("Upcoming appointments", "መጪ ቀጠሮዎች")}
                </h3>
                <p className="text-xs text-marketing-muted mt-0.5">
                  {t(
                    "Your scheduled visits with the care team.",
                    "ከጤና ቡድኑ ጋር የያዟቸው ቀጠሮዎች።",
                  )}
                </p>
              </div>
              {clientAppointments !== undefined && (
                <span className="rounded-full bg-marketing-sage px-3 py-1 text-xs font-bold text-marketing-primary">
                  {clientAppointments.length} {t("upcoming", "ቀጠሮዎች")}
                </span>
              )}
            </div>

            {clientAppointments === undefined ? (
              <p className="mt-6 text-sm text-marketing-muted">
                {t("Loading appointments...", "ቀጠሮዎችን በመጫን ላይ…")}
              </p>
            ) : clientAppointments.length > 0 ? (
              <div className="mt-6 space-y-4">
                {clientAppointments.map((appointment) => {
                  const date = new Date(appointment.scheduledAt);
                  return (
                    <article
                      key={appointment._id}
                      className="rounded-2xl border border-marketing-line bg-marketing-sage p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-3.5">
                          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-marketing-primary text-white">
                            <Calendar size={20} />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-marketing-primary">
                              {appointment.format === "online"
                                ? t("Online consultation", "የበይነመረብ ምክክር")
                                : t("In-person consultation", "የፊት ለፊት ምክክር")}
                            </span>
                            <h4 className="text-base font-bold text-marketing-forest">
                              {appointment.requestSummary ||
                                (appointment.requestType === "clinical"
                                  ? t("Health question", "የጤና ጥያቄ")
                                  : t("Counselling request", "የምክር ጥያቄ"))}
                            </h4>
                            <p className="mt-0.5 text-xs text-marketing-muted">
                              {date.toLocaleDateString(locale, {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                              })}{" "}
                              ·{" "}
                              {date.toLocaleTimeString(locale, {
                                hour: "numeric",
                                timeZoneName: "short",
                                minute: "2-digit",
                              })}{" "}
                              · {appointment.staffName}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                          {t("Scheduled", "ተይዟል")} ·{" "}
                          {appointment.durationMinutes} {t("min", "ደቂቃ")}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 rounded-2xl border border-dashed border-marketing-line p-8 text-center text-sm text-marketing-muted">
                {t("No upcoming appointments.", "ምንም መጪ ቀጠሮ የለም።")}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: LEARNING NOTES */}
      {currentTab === "saved" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-8 shadow-xs">
            <div className="border-b border-marketing-line pb-4 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-marketing-forest">
                  {t("Saved lessons", "የተቀመጡ ትምህርቶች")}
                </h3>
                <p className="text-xs text-marketing-muted mt-0.5">
                  {error
                    ? t(
                        "Could not update saved lessons. Try again.",
                        "የተቀመጡ ትምህርቶችን ማዘመን አልተቻለም። እንደገና ይሞክሩ።",
                      )
                    : t("Saved to your account", "በመለያዎ ተቀምጧል")}
                </p>
              </div>
              <Link
                href="/learn"
                className="text-xs font-bold text-marketing-primary hover:underline"
              >
                {t("Explore More Notes", "ተጨማሪ ትምህርቶችን ይመልከቱ")}
              </Link>
            </div>

            {loading ? (
              t("Loading…", "በመጫን ላይ…")
            ) : saved.length ? (
              saved.map((id) => {
                const lesson =
                  publishedEducation?.find((item) => item._id === id) ??
                  fallbackEducation.find((item) => item._id === id);
                return (
                  <div key={id} className="flex justify-between gap-4 py-4">
                    {publishedEducation === undefined ? (
                      t("Loading…", "በመጫን ላይ…")
                    ) : lesson ? (
                      <Link className="underline" href={"/learn/" + id}>
                        {language === "am"
                          ? lesson.titleAm || lesson.title
                          : lesson.title}
                      </Link>
                    ) : (
                      t("Lesson unavailable", "ትምህርቱ አልተገኘም")
                    )}
                    <button onClick={() => void toggleSaved(id)}>
                      {t("Remove", "አስወግድ")}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="mt-6 text-center">
                <Bookmark size={28} className="mx-auto text-marketing-muted" />
                <p className="mt-3 text-sm text-marketing-muted">
                  {t(
                    "No saved learning notes are available.",
                    "የተቀመጠ ትምህርት የለም።",
                  )}
                </p>
                <Link
                  href="/learn"
                  className="mt-3 inline-block text-xs font-bold text-marketing-primary hover:underline"
                >
                  {t("Browse the learning library", "ትምህርቶችን ይመልከቱ")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PROFILE & PREFERENCES */}
      {currentTab === "profile" && (
        <div className="max-w-2xl space-y-6">
          <div className="rounded-3xl border border-marketing-line bg-white p-6 sm:p-8 shadow-xs">
            <div className="border-b border-marketing-line pb-4">
              <h3 className="text-xl font-bold text-marketing-forest">
                {t("My details and preferences", "የግል መረጃዬ እና ምርጫዎቼ")}
              </h3>
              <p className="text-xs text-marketing-muted mt-0.5">
                {t(
                  "Update your personal details and language.",
                  "የግል መረጃዎን እና ቋንቋዎን ያዘምኑ።",
                )}
              </p>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-center gap-4">
                {user?.imageUrl ? (
                  <img
                    src={user.imageUrl}
                    alt={displayName}
                    className="size-16 rounded-full object-cover ring-2 ring-marketing-primary/20"
                  />
                ) : (
                  <div className="grid size-16 place-items-center rounded-full bg-marketing-primary text-2xl font-bold text-white shadow-xs">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="text-lg font-bold text-marketing-forest">
                    {displayName}
                  </h4>
                  <p className="text-xs text-marketing-muted">
                    {user?.primaryEmailAddress?.emailAddress ||
                      t("Verified Client Account", "የተረጋገጠ መለያ")}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-marketing-sage px-2.5 py-0.5 text-[10px] font-bold text-marketing-primary">
                    {t("Active Member", "ንቁ አባል")}
                  </span>
                </div>
              </div>

              {/* Language Preference */}
              <div className="pt-4 border-t border-marketing-line">
                <label className="block text-xs font-bold uppercase tracking-wider text-marketing-muted mb-2">
                  {t("Display & Content Language", "የማሳያና የይዘት ቋንቋ")}
                </label>
                <div className="flex rounded-full border border-marketing-line bg-white p-1 text-xs font-bold w-fit">
                  <button
                    type="button"
                    aria-pressed={language === "en"}
                    onClick={() => setLanguage("en")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      language === "en"
                        ? "bg-marketing-primary text-white shadow-2xs"
                        : "text-marketing-muted"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    aria-pressed={language === "am"}
                    onClick={() => setLanguage("am")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      language === "am"
                        ? "bg-marketing-primary text-white shadow-2xs"
                        : "text-marketing-muted"
                    }`}
                  >
                    አማርኛ (Amharic)
                  </button>
                </div>
              </div>

              {/* Account Security & Passwords */}
              <div className="pt-4 border-t border-marketing-line flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-marketing-forest">
                    {t(
                      "Account Security & Connected Methods",
                      "የመለያ ደህንነት እና የመግቢያ ዘዴዎች",
                    )}
                  </h5>
                  <p className="text-[11px] text-marketing-muted">
                    {t(
                      "Manage your sign-in methods, phone number, and active sessions.",
                      "የመግቢያ ዘዴዎችዎን፣ ስልክ ቁጥርዎን እና የገቡባቸውን መሣሪያዎች ያስተዳድሩ።",
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openUserProfile()}
                  className="rounded-full border border-marketing-line bg-white px-4 py-2 text-xs font-bold text-marketing-primary hover:bg-marketing-sage"
                >
                  {t("Manage Account", "መለያዎን ያስተዳድሩ")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function useRequestLabels() {
  const { t } = useMarketingLanguage();
  return {
    submitted: t("Submitted", "ገብቷል"),
    inReview: t("Under review", "በግምገማ ላይ"),
    contacted: t("Contacted", "ግንኙነት ተደርጓል"),
    closed: t("Closed", "ተዘግቷል"),
  };
}
function StatusBadge({ status }: { status: RequestStatus }) {
  const labels = useRequestLabels();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-marketing-line bg-marketing-sage text-marketing-forest px-3 py-1 text-xs font-bold">
      <span className="size-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}
function StatusTimeline({ status }: { status: RequestStatus }) {
  const labels = useRequestLabels();
  const steps = requestStatuses.map((key) => ({ key, label: labels[key] }));
  const statusIndex = steps.findIndex((s) => s.key === status);
  const activeIdx = statusIndex >= 0 ? statusIndex : 0;

  return (
    <div className="grid grid-cols-4 gap-2 pt-2">
      {steps.map((step, idx) => {
        const isDone = idx <= activeIdx;
        const isCurrent = idx === activeIdx;

        return (
          <div
            key={step.key}
            aria-current={isCurrent ? "step" : undefined}
            className="text-center"
          >
            <div
              className={`h-2 rounded-full mb-2 transition-all ${
                isDone ? "bg-marketing-primary" : "bg-marketing-sage"
              } ${isCurrent ? "ring-2 ring-marketing-primary/20" : ""}`}
            />
            <span
              className={`text-[10px] sm:text-xs font-bold leading-tight block ${
                isDone ? "text-marketing-forest" : "text-marketing-muted"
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
