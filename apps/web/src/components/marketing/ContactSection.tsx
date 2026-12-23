"use client";

import Link from "next/link";
import { useState } from "react";

import {
  PhoneCall,
  MessageSquare,
  Mail,
  MapPin,
  ShieldAlert,
  Send,
  CheckCircle2,
  ExternalLink,
  Heart,
} from "lucide-react";
import { useMarketingLanguage } from "./MarketingLanguageContext";

export function ContactSection() {
  const { language, t } = useMarketingLanguage();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [topic, setTopic] = useState("general");
  const [note, setNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !contact) return;
    const subject = encodeURIComponent(
      `Trinity Health Contact: ${topic} - ${name}`,
    );
    const body = encodeURIComponent(
      `Name: ${name}\nContact: ${contact}\nTopic: ${topic}\n\nNote:\n${note}`,
    );
    window.location.href = `mailto:support@trinityhealth.et?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  const contactChannels = [
    {
      id: "hotline",
      icon: PhoneCall,
      titleEn: "Call our care team",
      titleAm: "ለጤና ቡድናችን ይደውሉ",
      value: "+251 98 872 0194",
      actionHref: "tel:+251988720194",
      noteEn: "Mon – Sat, 8:00 AM – 7:00 PM (EAT) · Amharic & English",
      noteAm: "ከሰኞ – ቅዳሜ፣ ከጠዋቱ 2፡00 – ምሽቱ 1፡00 · በአማርኛ እና በእንግሊዝኛ",
    },
    {
      id: "emergency",
      icon: ShieldAlert,
      titleEn: "National health hotline",
      titleAm: "ብሔራዊ የጤና ስልክ",
      value: "952",
      actionHref: "tel:952",
      noteEn: "Official 24/7 Ethiopian Government Health Hotline",
      noteAm: "በኢትዮጵያ መንግስት የተዘጋጀ ነፃ የ24 ሰዓት የጤና መረጃ መስመር",
    },
    {
      id: "telegram",
      icon: MessageSquare,
      titleEn: "Join us on Telegram",
      titleAm: "በቴሌግራም ይቀላቀሉን",
      value: "@Trinity_health_solution",
      actionHref: "https://t.me/Trinity_health_solution",
      noteEn: "Daily maternal tips, Q&As, & peer community support",
      noteAm: "ዕለታዊ የእናቶች ጤና ምክሮች፣ ጥያቄና መልሶች እና ልምድ ልውውጥ",
    },
    {
      id: "consultation",
      icon: Heart,
      titleEn: "Request a consultation",
      titleAm: "የምክክር ቀጠሮ ይጠይቁ",
      value: t("Trinity Client Portal", "የደንበኞች ፖርታል"),
      actionHref: "/portal/consultations/new",
      noteEn: "Request personalized maternal & child health follow-up",
      noteAm: "የተመቻቸ የእናቶችና የህፃናት ጤና ክትትል ጥያቄ ያቅርቡ",
    },
  ];

  return (
    <section id="contact" lang={language} className="bg-marketing-sage">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12">
        <div>
          <h2>{t("Get in touch", "ያግኙን")}</h2>
          <p className="mt-4">
            {t(
              "For urgent help, contact local emergency services or go to the nearest health facility now. Do not wait for an online reply.",
              "ለአስቸኳይ እርዳታ የአደጋ ጊዜ አገልግሎትን ያነጋግሩ ወይም ወዲያውኑ ወደ ቅርብ የጤና ተቋም ይሂዱ። የመስመር ላይ ምላሽ አይጠብቁ።",
            )}
          </p>
          <div className="mt-6 divide-y divide-marketing-line">
            {contactChannels.map((channel) => {
              const Icon = channel.icon;
              return (
                <a
                  key={channel.id}
                  href={channel.actionHref}
                  className="group flex items-start gap-3 py-4 sm:gap-5"
                >
                  <Icon
                    size={22}
                    aria-hidden
                    className="mt-1 shrink-0 text-marketing-primary"
                  />
                  <div className="min-w-0">
                    <h3 className="font-semibold">
                      {t(channel.titleEn, channel.titleAm)}
                    </h3>
                    <p className="wrap-anywhere text-marketing-primary group-hover:underline">
                      {channel.value}
                    </p>
                    <p className="mt-1 text-sm text-marketing-muted">
                      {t(channel.noteEn, channel.noteAm)}
                    </p>
                  </div>
                  <ExternalLink
                    size={16}
                    aria-hidden
                    className="ml-auto mt-1 shrink-0 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1"
                  />
                </a>
              );
            })}
          </div>
          <address className="space-y-2 border-t border-marketing-line pt-5 text-sm not-italic">
            <p className="flex items-center gap-3">
              <MapPin size={18} aria-hidden />
              {t(
                "Papyrus Building, 9th floor, Bahir Dar, Ethiopia",
                "ኢትዮጵያ፣ ባህር ዳር፣ ፓፒረስ ህንፃ፣ 9ኛ ፎቅ",
              )}
            </p>
            <a
              className="flex items-center gap-3 hover:underline"
              href="mailto:support@trinityhealth.et"
            >
              <Mail size={18} aria-hidden />
              support@trinityhealth.et
            </a>
          </address>
        </div>
        <div className="min-w-0 rounded-2xl bg-marketing-canvas p-5 sm:p-10">
          <h3 className="mb-6 text-2xl font-semibold">
            {t("Write to our team", "ለቡድናችን ይጻፉ")}
          </h3>
          {submitted ? (
            <div
              role="status"
              className="rounded-xl border border-marketing-line bg-marketing-sage p-5 text-center space-y-2"
            >
              <CheckCircle2
                size={26}
                className="mx-auto text-marketing-primary"
              />
              <p className="text-sm font-bold text-marketing-primary">
                {language === "am"
                  ? "በኢሜይል መተግበሪያዎ ረቂቁን ይመልከቱና ይላኩ።"
                  : "Review the draft in your email app and press Send to finish."}
              </p>
              <p className="text-xs text-marketing-muted">
                {language === "am"
                  ? "የኢሜይል መተግበሪያዎ ካልተከፈተ፣ +251 98 872 0194 ላይ ይደውሉ።"
                  : "If your email app did not open, call us at +251 98 872 0194."}
              </p>
              <button
                type="button"
                className="cursor-pointer underline"
                onClick={() => setSubmitted(false)}
              >
                {t("Edit message", "መልዕክቱን ያስተካክሉ")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <p className="client-feedback">
                {t(
                  "For general enquiries only. Keep personal health details out of email.",
                  "ለአጠቃላይ ጥያቄዎች ብቻ። የግል የጤና መረጃ በኢሜይል አይላኩ።",
                )}{" "}
                <Link className="underline" href="/portal/consultations/new">
                  {t("Request private care", "የግል ምክክር ይጠይቁ")}
                </Link>
              </p>
              <div>
                <label
                  htmlFor="message-name"
                  className="block text-marketing-muted font-medium mb-1"
                >
                  {language === "am" ? "ሙሉ ስም *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  id="message-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-marketing-muted/60 bg-marketing-canvas px-3 py-3 text-base focus:outline-marketing-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="message-contact"
                  className="block text-marketing-muted font-medium mb-1"
                >
                  {language === "am"
                    ? "ስልክ ቁጥር ወይም ኢሜይል *"
                    : "Phone or Email *"}
                </label>
                <input
                  type="text"
                  required
                  id="message-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full rounded-lg border border-marketing-muted/60 bg-marketing-canvas px-3 py-3 text-base focus:outline-marketing-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="message-topic"
                  className="block text-marketing-muted font-medium mb-1"
                >
                  {language === "am" ? "የጥያቄው ርዕስ" : "Inquiry Topic"}
                </label>
                <select
                  id="message-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-lg border border-marketing-muted/60 bg-marketing-canvas px-3 py-3 text-base focus:outline-marketing-primary"
                >
                  <option value="lactation">
                    {language === "am"
                      ? "የጡት ማጥባት ወይም የእናቶች ጤና ጥያቄ"
                      : "Lactation or Maternal Care"}
                  </option>
                  <option value="nutrition">
                    {language === "am"
                      ? "የህፃናት አመጋገብ ወይም የጓዳ አዘገጃጀት"
                      : "Child Nutrition or Pantry Recipes"}
                  </option>
                  <option value="opal">
                    {language === "am"
                      ? "ስለ ኦፓል ጥያቄ ወይም አስተያየት"
                      : "Help with Opal"}
                  </option>
                  <option value="general">
                    {language === "am" ? "አጠቃላይ ጥያቄ" : "General Inquiry"}
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="message-note"
                  className="block text-marketing-muted font-medium mb-1"
                >
                  {language === "am" ? "መልዕክትዎ" : "Message / Question"}
                </label>
                <textarea
                  rows={2}
                  id="message-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-lg border border-marketing-muted/60 bg-marketing-canvas px-3 py-3 text-base focus:outline-marketing-primary"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-marketing-primary px-4 py-3 font-semibold text-marketing-ivory hover:bg-marketing-forest"
              >
                <span>{t("Open email draft", "ወደ ኢሜይል ይቀጥሉ")}</span>
                <Send size={13} />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
