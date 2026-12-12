"use client";

import Link from "next/link";
import { Wordmark } from "./Wordmark";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { Globe, PhoneCall, MessageSquare } from "lucide-react";

export function MarketingFooter() {
  const { language, toggleLanguage, t } = useMarketingLanguage();

  return (
    <footer className="border-t border-white/15 bg-marketing-primary text-white">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-12 sm:px-8 sm:pt-20 sm:pb-16 lg:px-12">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Wordmark & Mission */}
          <div className="space-y-4">
            <div className="[&_img]:brightness-0 [&_img]:invert">
              <Wordmark />
            </div>
            <p className="text-xs leading-relaxed text-white/75">
              {t(
                "Community-first, culturally rooted health education for Ethiopian families, health workers, and public health partners.",
                "ለኢትዮጵያውያን ቤተሰቦች፣ የጤና ሰራተኞች እና አጋር ድርጅቶች የተዘጋጀ ማህበረሰብ-መር የጤና ትምህርት።",
              )}
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={toggleLanguage}
                className="flex items-center gap-1.5 rounded-full border border-[#cbd5c8] bg-white px-3 py-1 text-xs font-semibold text-[#254935] hover:border-[#1c573e]"
              >
                <Globe size={13} />
                <span>
                  {language === "am" ? "Switch to English" : "ወደ አማርኛ ቀይር"}
                </span>
              </button>
            </div>
          </div>

          {/* Col 2: Services & Learning */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              {t("Services & Learning", "አገልግሎቶች እና ትምህርት")}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-xs font-medium text-white/80">
              <li>
                <Link href="/services" className="hover:text-white">
                  {t("Maternal & Child Services", "የእናቶችና ህፃናት አገልግሎቶች")}
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white">
                  {t("Maternal & Infant Products", "የእናቶችና ህፃናት ጤና ምርቶች")}
                </Link>
              </li>
              <li>
                <Link href="/ask-opal" className="hover:text-white">
                  {t("Ask Opal", "ኦፓል የጤና ረዳት")}
                </Link>
              </li>
              <li>
                <Link href="/learn" className="hover:text-white">
                  {t("Learning Library", "የትምህርት ቤተ-መጽሐፍት")}
                </Link>
              </li>
              <li>
                <Link href="/learn" className="hover:text-white">
                  {t("Nutrition Lessons", "የአመጋገብ ትምህርቶች")}
                </Link>
              </li>
              <li>
                <a href="#mobile-app" className="hover:text-white">
                  {t("Download Android App", "የአንድሮይድ መተግበሪያ")}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Collaboration & Care */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              {t("Collaboration & Care", "አጋርነት እና ፖርታሎች")}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-xs font-medium text-white/80">
              <li>
                <a
                  href="mailto:partnerships@trinityhealth.et"
                  className="hover:text-white font-semibold text-white"
                >
                  {t("Become a Partner", "አጋራችን ይሁኑ (Partners)")}
                </a>
              </li>
              <li>
                <Link
                  href="/portal/consultations/new"
                  className="hover:text-white"
                >
                  {t("Request an appointment", "የባለሙያ ቀጠሮ ይያዙ")}
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-white">
                  {t("My account", "የእኔ መለያ")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact & Hotlines */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              {t("Direct Contact & Support", "የቀጥታ ድጋፍ እና ስልኮች")}
            </h4>
            <div className="mt-4 flex flex-col gap-3 text-xs text-white/80">
              <a
                href="tel:+251988720194"
                className="flex items-center gap-2 font-bold text-white hover:underline"
              >
                <PhoneCall size={14} className="shrink-0" />
                <span>+251 98 872 0194 (Support)</span>
              </a>
              <a
                href="tel:952"
                className="flex items-center gap-2 font-bold text-orange-200 hover:underline"
              >
                <span className="rounded bg-[#ffece2] px-1.5 py-0.5 text-[11px] font-extrabold text-[#a74619]">
                  952
                </span>
                <span>
                  {t("National Emergency Hotline", "ብሄራዊ የጤና መረጃ ስልክ")}
                </span>
              </a>
              <a
                href="https://t.me/Trinity_health_solution"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sky-200 hover:underline"
              >
                <MessageSquare size={14} className="shrink-0" />
                <span>@Trinity_health_solution</span>
              </a>
              <a
                href="#contact"
                className="text-xs text-white/75 hover:text-white pt-1"
              >
                {t("Visit Contact & Office Info →", "የአድራሻ ዝርዝሮችን ይመልከቱ →")}
              </a>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-[11px] text-white/65">
          <span>{t("Team access", "የሰራተኞች መግቢያ")}</span>
          <Link href="/staff" className="hover:text-white">
            {t("Staff sign-in", "የሰራተኞች መግቢያ")}
          </Link>
          <Link href="/admin" className="hover:text-white">
            {t("Admin sign-in", "የአስተዳደር መግቢያ")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
