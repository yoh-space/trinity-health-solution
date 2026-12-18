"use client";

import Link from "next/link";
import { Wordmark } from "./Wordmark";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { Globe, PhoneCall, MessageSquare } from "lucide-react";

export function MarketingFooter() {
  const { language, toggleLanguage, t } = useMarketingLanguage();

  return (
    <footer
      lang={language}
      className="border-t border-marketing-canvas/15 bg-marketing-forest text-marketing-canvas"
    >
      <div className="mx-auto max-w-7xl px-5 pt-14 pb-28 sm:px-8 sm:pt-20 sm:pb-24 lg:px-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Wordmark & Mission */}
          <div className="space-y-4">
            <div className="[&_img]:brightness-0 [&_img]:invert">
              <Wordmark />
            </div>
            <p className="text-sm leading-relaxed text-marketing-canvas/75">
              {t(
                "Community-first, culturally rooted health education for Ethiopian families, health workers, and public health partners.",
                "ለኢትዮጵያውያን ቤተሰቦች፣ የጤና ሰራተኞች እና አጋር ድርጅቶች የተዘጋጀ ማህበረሰብ-መር የጤና ትምህርት።",
              )}
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={toggleLanguage}
                className="flex items-center gap-1.5 rounded-full border border-marketing-line bg-marketing-canvas px-3 py-1 text-sm font-semibold text-marketing-forest hover:border-marketing-primary"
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
            <h4 className="text-xs font-bold uppercase tracking-wider text-marketing-wheat">
              {t("Services & Learning", "አገልግሎቶች እና ትምህርት")}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm font-medium text-marketing-canvas/80">
              <li>
                <Link href="/services" className="hover:text-marketing-canvas">
                  {t("Maternal & Child Services", "የእናቶችና ህፃናት አገልግሎቶች")}
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-marketing-canvas">
                  {t("Maternal & Infant Products", "የእናቶችና ህፃናት ጤና ምርቶች")}
                </Link>
              </li>
              <li>
                <Link href="/ask-opal" className="hover:text-marketing-canvas">
                  {t("Ask Opal", "ኦፓል የጤና ረዳት")}
                </Link>
              </li>
              <li>
                <Link href="/learn" className="hover:text-marketing-canvas">
                  {t("Learning Library", "የትምህርት ቤተ-መጽሐፍት")}
                </Link>
              </li>
              <li>
                <Link href="/learn" className="hover:text-marketing-canvas">
                  {t("Nutrition Lessons", "የአመጋገብ ትምህርቶች")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#mobile-app"
                  className="hover:text-marketing-canvas"
                >
                  {t("Download Android App", "የአንድሮይድ መተግበሪያ")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Collaboration & Care */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-marketing-wheat">
              {t("Collaboration & Care", "አጋርነት እና ፖርታሎች")}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm font-medium text-marketing-canvas/80">
              <li>
                <a
                  href="mailto:partnerships@trinityhealth.et"
                  className="hover:text-marketing-canvas font-semibold text-marketing-canvas"
                >
                  {t("Become a Partner", "አጋራችን ይሁኑ (Partners)")}
                </a>
              </li>
              <li>
                <Link
                  href="/portal/consultations/new"
                  className="hover:text-marketing-canvas"
                >
                  {t("Request an appointment", "የባለሙያ ቀጠሮ ይያዙ")}
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-marketing-canvas">
                  {t("My account", "የእኔ መለያ")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact & Hotlines */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-marketing-wheat">
              {t("Direct Contact & Support", "የቀጥታ ድጋፍ እና ስልኮች")}
            </h4>
            <div className="mt-4 flex flex-col gap-3 text-sm text-marketing-canvas/80">
              <a
                href="tel:+251988720194"
                className="flex items-center gap-2 font-bold text-marketing-canvas hover:underline"
              >
                <PhoneCall size={14} className="shrink-0" />
                <span>+251 98 872 0194 (Support)</span>
              </a>
              <a
                href="tel:952"
                className="flex items-center gap-2 font-bold text-marketing-wheat hover:underline"
              >
                <span className="rounded bg-marketing-wheat px-1.5 py-0.5 text-[11px] font-extrabold text-marketing-forest">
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
                className="flex items-center gap-2 text-marketing-ivory hover:underline"
              >
                <MessageSquare size={14} className="shrink-0" />
                <span>@Trinity_health_solution</span>
              </a>
              <Link
                href="/about#contact"
                className="text-sm text-marketing-canvas/75 hover:text-marketing-canvas pt-1"
              >
                {t("Visit Contact & Office Info →", "የአድራሻ ዝርዝሮችን ይመልከቱ →")}
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-marketing-canvas/15 pt-5 text-[11px] text-marketing-canvas/65">
          <span>{t("Team access", "የሰራተኞች መግቢያ")}</span>
          <Link href="/staff" className="hover:text-marketing-canvas">
            {t("Staff sign-in", "የሰራተኞች መግቢያ")}
          </Link>
          <Link href="/admin" className="hover:text-marketing-canvas">
            {t("Admin sign-in", "የአስተዳደር መግቢያ")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
