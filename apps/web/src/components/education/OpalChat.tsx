"use client";

import {
  topics,
  type Topic,
} from "../../../../../packages/backend/lib/opal/focus";
import { useConversation } from "../chat/OpalSession";
import type { useOpalPerson } from "../../../../../packages/backend/lib/useService";
import Link from "next/link";
import { PersonPicker, Intake } from "../services/ServiceControls";
import { ProfileService } from "../nutrition/ProfileService";
import { useAction } from "convex/react";
import { anyApi } from "convex/server";
import { useState, useRef, useEffect } from "react";
import {
  ShieldCheck,
  Send,
  MessageSquare,
  Activity,
  Droplets,
  Baby,
  HeartPulse,
  RotateCcw,
} from "lucide-react";
import { getOpalErrorMessage } from "@/lib/opalChat";
import { OpalMessageRenderer } from "@/components/education/OpalMessageRenderer";
import { OpalConsentModal } from "@/components/education/OpalConsentModal";
import { OpalQuickTools } from "@/components/education/OpalQuickTools";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";

interface PromptItem {
  en: string;
  am: string;
  icon: typeof Droplets;
}

const PROMPT_SUGGESTIONS: PromptItem[] = [
  {
    en: "How do I make drinking water safe for my family?",
    am: "በቤት ውስጥ የመጠጥ ውሃን እንዴት አስተማማኝ ማድረግ ይቻላል?",
    icon: Droplets,
  },
  {
    en: "What nutritious foods should I choose during pregnancy?",
    am: "በእርግዝና ወቅት ምን አይነት አልሚ ምግቦችን መመገብ አለብኝ?",
    icon: HeartPulse,
  },
  {
    en: "What should I feed my 6-month-old infant?",
    am: "ለ 6 ወር ህጻን ምን አይነት ተጨማሪ ምግብ መስጠት አለብኝ?",
    icon: Baby,
  },
  {
    en: "How can I keep food preparation clean at home?",
    am: "የምግብ ማዘጋጃ ቦታን እንዴት በንጽህና መያዝ እችላለሁ?",
    icon: Activity,
  },
];

export function OpalChat() {
  const { family } = useConversation();
  return <Session key={family.sessionKey} family={family} />;
}
function Session({ family }: { family: ReturnType<typeof useOpalPerson> }) {
  const { origin, setOrigin } = useConversation();
  const askOpal = useAction(anyApi.opal.ask);
  const hasSavedProfile = !!family.scope;
  const { language, t } = useMarketingLanguage();
  const am = language === "am";

  // Active view tab on mobile screens
  const [mobileTab, setMobileTab] = useState<"chat" | "tools">("chat");

  const {
    draft,
    setDraft,
    busy: isSending,
    setIsSending,
    error,
    setError,
    consent: hasConsented,
    setConsent: setHasConsented,
    messages,
    setMessages,
  } = useConversation();
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  // Optional profile context
  const [profileContext, setProfileContext] = useState<{
    includeProfileContext: boolean;
  }>({
    includeProfileContext: false,
  });

  const [topic, pickTopic] = useState<Topic>("auto");
  const [follow, include] = useState(false);
  const last = messages[messages.length - 1];
  const prior = messages[messages.length - 2];
  const previousQuestion =
    last?.role === "opal" && last.redFlag === "none" && prior?.role === "user"
      ? prior.text
      : undefined;
  const thread = useRef<HTMLDivElement>(null);
  const [previous, setPrevious] = useState<Array<typeof messages>>([]);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, isSending, mobileTab]);
  function switchChat(index?: number) {
    if (isSending) return;
    const next = index === undefined ? [] : previous[index];
    const others = previous.filter((_, i) => i !== index);
    setPrevious((messages.length ? [messages, ...others] : others).slice(0, 5));
    include(false);
    pickTopic("auto");
    setMessages(next);
    setError("");
    setDraft("");
    setPendingQuestion(null);
    setMobileTab("chat");
    setHasConsented(false);
    setProfileContext({ includeProfileContext: false });
  }

  // Initiates question sending with Just-In-Time consent modal check
  const handleInitiateAsk = (questionText: string) => {
    const text = questionText.trim();
    if (!text || isSending) return;

    if (!hasConsented) {
      setPendingQuestion(text);
      setConsentModalOpen(true);
      return;
    }

    void executeAsk(text, profileContext);
  };

  const handleConsentConfirmed = (options: {
    includeProfileContext: boolean;
  }) => {
    setHasConsented(true);
    setProfileContext(options);
    setConsentModalOpen(false);

    const questionToSend = pendingQuestion || draft.trim();
    if (questionToSend) {
      setPendingQuestion(null);
      void executeAsk(questionToSend, options);
    }
  };

  const executeAsk = async (
    text: string,
    context: {
      includeProfileContext: boolean;
    },
  ) => {
    setError("");
    setIsSending(true);
    family.checkRepeat(messages, text);
    include(false);
    setMessages((curr) => [...curr, { role: "user", text }]);
    setDraft("");

    try {
      const response = await askOpal({
        consented: true,
        language,
        question: text,
        topic,
        previousQuestion: follow ? previousQuestion : undefined,
        ...(context.includeProfileContext
          ? {
              includeProfileContext: true,
              profileConsented: true,
              profile: family.scope,
            }
          : {}),
      });

      setMessages((curr) => [
        ...curr,
        {
          role: "opal",
          text: response.answer,
          sources: response.sources,
          documents: response.documents,
          redFlag: response.redFlag,
          structured: response.structured,
        },
      ]);
    } catch (reqError) {
      setDraft(text);
      setMessages((curr) => curr.slice(0, -1));
      setError(getOpalErrorMessage(reqError, language));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="py-6 sm:py-10">
      <section className="rail">
        {origin.startsWith("/") && (
          <Link
            className="more"
            onClick={() => setOrigin("resume:" + origin)}
            href={origin}
          >
            {t("Return to previous page", "ወደ ቀድሞው ገጽ ተመለስ")}
          </Link>
        )}
        <p className="mb-3 text-sm">
          {t(
            "This conversation stays in this tab until refresh, sign-out or a profile change.",
            "ውይይቱ ገጹን እስኪያድሱ፣ እስኪወጡ ወይም መገለጫ እስኪቀይሩ ይቆያል።",
          )}
        </p>
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <PersonPicker family={family} />
          <details className="fold">
            <summary>
              {t("Topic", "ርዕስ")} · {topics[topic][am ? 1 : 0]}
            </summary>
            <label className="text-sm font-bold">
              {t("Question topic", "የጥያቄ ርዕስ")}
              <select
                className="mt-1 block min-h-11 rounded-xl border border-marketing-line bg-marketing-canvas px-3"
                value={topic}
                onChange={(e) => pickTopic(e.target.value as Topic)}
              >
                {Object.entries(topics).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label[am ? 1 : 0]}
                  </option>
                ))}
              </select>
            </label>
          </details>
          {hasConsented &&
            hasSavedProfile &&
            !profileContext.includeProfileContext && (
              <button
                type="button"
                className="underline"
                disabled={isSending}
                onClick={() => setHasConsented(false)}
              >
                {t("Review sharing on next send", "በሚቀጥለው ጥያቄ ፈቃድ ይገምግሙ")}
              </button>
            )}
          {profileContext.includeProfileContext && (
            <button
              className="underline"
              onClick={() =>
                setProfileContext({ includeProfileContext: false })
              }
            >
              {t("Stop using profile", "መገለጫ መጠቀም አቁም")}
            </button>
          )}
          {family.active && <Intake person={family.active} />}
          {!family.scope && (
            <a
              className="underline"
              href={"/portal/profile?person=" + (family.active?.id ?? "")}
            >
              {t(
                "General answers · manage permissions",
                "አጠቃላይ መልስ · ፈቃድ ያስተዳድሩ",
              )}
            </a>
          )}
        </div>
        <div className="row justify-between">
          <h1>{t("Ask Opal", "ኦፓልን ይጠይቁ")}</h1>
          <a className="more" href="tel:952">
            {t("National health hotline", "ብሔራዊ የጤና ስልክ")} · 952
          </a>
        </div>
        <p className="hint mt-3">
          {t(
            "AI health education in English and Amharic. For urgent symptoms, seek immediate medical care.",
            "በአማርኛና በእንግሊዝኛ በሰው ሰራሽ አስተውሎት የታገዘ የጤና ትምህርት። ለአስቸኳይ ምልክቶች ወዲያውኑ ሕክምና ይፈልጉ።",
          )}
        </p>
        <div>
          {/* Mobile Tab Switcher */}
          <div className="mt-6 flex rounded-2xl border border-marketing-line bg-marketing-canvas p-1 text-xs font-bold lg:hidden">
            <button
              type="button"
              aria-pressed={mobileTab === "chat"}
              onClick={() => setMobileTab("chat")}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 transition ${
                mobileTab === "chat"
                  ? "bg-marketing-primary text-marketing-canvas shadow-xs"
                  : "text-marketing-muted"
              }`}
            >
              <MessageSquare size={14} />
              <span>{am ? "የኦፓል ውይይት" : "Message Opal"}</span>
            </button>
            <button
              type="button"
              aria-pressed={mobileTab === "tools"}
              onClick={() => setMobileTab("tools")}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 transition ${
                mobileTab === "tools"
                  ? "bg-marketing-primary text-marketing-canvas shadow-xs"
                  : "text-marketing-muted"
              }`}
            >
              <Activity size={14} />
              <span>{am ? "የጤና ስሌቶችና መሳሪያዎች" : "Health Tools"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Workspace */}
      <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Health Tools & Calculators */}
          <div
            className={`lg:col-span-5 xl:col-span-4 ${
              mobileTab === "tools" ? "block" : "hidden lg:block"
            }`}
          >
            {previous.length > 0 && (
              <details className="fold mb-4">
                <summary>
                  {t("Recent chats on this page", "የዚህ ገጽ ውይይቶች")}
                </summary>
                <div className="stack">
                  {previous.map((chat, i) => (
                    <button
                      key={i}
                      disabled={isSending}
                      className="truncate text-left hover:underline"
                      onClick={() => switchChat(i)}
                    >
                      {chat[0].text}
                    </button>
                  ))}
                  <button className="more" onClick={() => setPrevious([])}>
                    {t("Clear recent chats", "ውይይቶችን አጽዳ")}
                  </button>
                </div>
              </details>
            )}
            {family.active?.relationship === "child" ? (
              <a
                className="more"
                href={"/nutrition/infant-feeding?person=" + family.active.id}
              >
                {t("Child feeding guidance", "የልጅ አመጋገብ")}
              </a>
            ) : (
              <ProfileService person={family.active?.id} service="calculator">
                <OpalQuickTools
                  language={language}
                  onSelectPrompt={(text) => {
                    setMobileTab("chat");
                    handleInitiateAsk(text);
                  }}
                />
              </ProfileService>
            )}
          </div>

          {/* RIGHT COLUMN: Conversational Opal Chat Stream */}
          <div
            className={`lg:col-span-7 xl:col-span-8 ${
              mobileTab === "chat" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex flex-col rounded-xl border border-marketing-line bg-marketing-canvas shadow-xs h-[clamp(30rem,75dvh,48rem)]">
              {/* Chat Sub-Header */}
              <div className="flex items-center justify-between border-b border-marketing-line px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-marketing-sage text-marketing-primary">
                    <MessageSquare size={15} />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-marketing-forest">
                      {am ? "የኦፓል የጤና ውይይት" : "Ask Opal"}
                    </h2>
                    <p className="text-xs text-marketing-muted">
                      {am
                        ? "በGoogle Gemini እና በትሪኒቲ ትምህርቶች የተደገፈ"
                        : "AI assistant · Check important advice with your care team"}
                    </p>
                  </div>
                </div>

                {messages.length > 0 && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => switchChat()}
                    className="flex items-center gap-1 text-sm font-semibold text-marketing-muted hover:text-marketing-forest"
                  >
                    <RotateCcw size={12} />
                    <span>{am ? "አዲስ ውይይት" : "New chat"}</span>
                  </button>
                )}
              </div>

              {/* Message Thread */}
              <div
                ref={thread}
                role="log"
                aria-live="polite"
                className="min-h-0 flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto wrap-anywhere"
              >
                {/* Empty State Welcome Card */}
                {messages.length === 0 && (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-marketing-line bg-marketing-sage p-5 text-xs sm:text-sm leading-relaxed text-marketing-muted">
                      <div className="flex items-start gap-3">
                        <ShieldCheck
                          size={20}
                          className="text-marketing-primary shrink-0 mt-0.5"
                        />
                        <div>
                          <p className="font-bold text-marketing-forest text-sm mb-1">
                            {am
                              ? "እንኳን ወደ ኦፓል በደህና መጡ"
                              : "Welcome to Opal Health Guide"}
                          </p>
                          <p>
                            {am
                              ? "ስለ ህፃናት አመጋገብ፣ የእርግዝና እንክብካቤ፣ አስተማማኝ ውሃ እና የምግብ ንጽህና ጥያቄ ይጠይቁ።"
                              : "Ask about feeding, maternal nutrition or safe water. Leave out names and other identifying information."}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Quick Inquiry Chips */}
                    <div>
                      <span className="block text-sm font-bold uppercase tracking-wider text-marketing-muted mb-2.5">
                        {am ? "የተለመዱ ጥያቄዎች (በ 1-ክሊክ ይጠይቁ)" : "Try a question"}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PROMPT_SUGGESTIONS.map((item, idx) => {
                          const Icon = item.icon;
                          const text = am ? item.am : item.en;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleInitiateAsk(text)}
                              disabled={isSending}
                              className="group flex items-start gap-2.5 rounded-2xl border border-marketing-line bg-marketing-canvas p-3 text-left text-xs font-semibold text-marketing-muted shadow-2xs hover:border-marketing-primary hover:bg-marketing-sage transition active:scale-98"
                            >
                              <div className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-marketing-sage text-marketing-primary mt-0.5 group-hover:bg-marketing-primary group-hover:text-marketing-canvas transition">
                                <Icon size={13} />
                              </div>
                              <span className="leading-snug">{text}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Message Bubbles */}
                {messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`${
                      message.role === "user"
                        ? "ml-auto max-w-[85%] rounded-2xl bg-marketing-primary p-4 text-marketing-canvas shadow-xs text-xs sm:text-sm leading-relaxed"
                        : "max-w-full rounded-2xl border border-marketing-line bg-marketing-sage p-4 sm:p-5 text-marketing-forest shadow-2xs"
                    }`}
                  >
                    {message.role === "user" ? (
                      <p className="whitespace-pre-line">{message.text}</p>
                    ) : (
                      <>
                        <OpalMessageRenderer
                          text={message.text}
                          structured={message.structured}
                          language={language}
                          sources={message.sources}
                          redFlag={message.redFlag}
                        />
                        {message.documents?.length ? (
                          <details className="mt-3 text-xs">
                            <summary className="cursor-pointer font-bold">
                              {t("Documents retrieved", "የተገኙ ሰነዶች")}
                            </summary>
                            <ul>
                              {message.documents.map((d) => (
                                <li key={d}>{d}</li>
                              ))}
                            </ul>
                          </details>
                        ) : null}
                        {message.redFlag === "clinical" && (
                          <a
                            className="underline"
                            href={
                              "/portal/consultations/new?person=" +
                              (family.active?.id ?? "")
                            }
                          >
                            {t("Request a consultation", "ምክክር ይጠይቁ")}
                          </a>
                        )}
                      </>
                    )}
                  </div>
                ))}

                {previousQuestion && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={follow}
                      onChange={(e) => include(e.target.checked)}
                    />
                    {t(
                      "Send my previous question to Gemini with my next message only",
                      "የቀድሞውን ጥያቄ ከቀጣዩ መልዕክት ጋር ብቻ ለ Gemini ላክ",
                    )}
                  </label>
                )}
                {isSending && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-marketing-muted p-2">
                    <div className="size-2 rounded-full bg-marketing-primary motion-safe:animate-pulse" />
                    <span>
                      {am
                        ? "ኦፓል መልስ እያዘጋጀ ነው..."
                        : "Opal is preparing guidance..."}
                    </span>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-marketing-ivory border border-marketing-alert p-3 text-xs text-marketing-alert"
                  >
                    {error}
                  </p>
                )}
              </div>

              {/* Chat Input Dock */}
              <div className="border-t border-marketing-line p-4 sm:p-5 bg-marketing-sage rounded-b-xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleInitiateAsk(draft);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    aria-label={t("Your question", "ጥያቄዎ")}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={1000}
                    disabled={isSending}
                    placeholder={
                      am
                        ? "ስለ ውሃ ንጽህና፣ ህፃናት አመጋገብ ወይም እርግዝና ይጠይቁ..."
                        : "Ask about infant feeding, water safety, nutrition..."
                    }
                    className="min-w-0 flex-1 rounded-2xl border border-marketing-line bg-marketing-canvas px-4 py-3 text-xs sm:text-sm text-marketing-forest placeholder:text-marketing-muted outline-hidden focus:border-marketing-primary focus:ring-1 focus:ring-marketing-primary"
                  />

                  <button
                    type="submit"
                    disabled={!draft.trim() || isSending}
                    aria-label={am ? "ላክ" : "Send question"}
                    className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-marketing-primary text-marketing-canvas shadow-xs hover:bg-marketing-forest transition disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
                  >
                    <Send size={15} />
                  </button>
                </form>

                <p className="mt-2 text-center text-xs text-marketing-muted">
                  {am
                    ? "ኦፓል አጠቃላይ የትምህርት መረጃ ብቻ ይሰጣል፤ ለግል የህክምና ምርመራ ወይም መድኃኒት ማዘዣ ብቁ የጤና ባለሙያ ያማክሩ።"
                    : "Educational guidance only, not individual medical diagnosis or therapy."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Just-In-Time Data Sharing Consent Modal */}
      <OpalConsentModal
        key={String(consentModalOpen)}
        isOpen={consentModalOpen}
        onClose={() => {
          setConsentModalOpen(false);
          setPendingQuestion(null);
        }}
        onConfirm={handleConsentConfirmed}
        language={language}
        hasSavedProfile={hasSavedProfile === true}
      />
    </div>
  );
}
