"use client";

import Link from "next/link";
import { Fraunces, Noto_Serif_Ethiopic } from "next/font/google";
import { ArrowDown, ArrowRight, Smartphone } from "lucide-react";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { HeroFeaturedLesson } from "./HeroFeaturedLesson";
import styles from "./MarketingHero.module.css";

const display = Fraunces({ subsets: ["latin"], style: ["normal", "italic"] });
const ethiopic = Noto_Serif_Ethiopic({ subsets: ["ethiopic"], preload: false });

export function MarketingHero() {
  const { language, t } = useMarketingLanguage();
  const heading = language === "am" ? ethiopic : display;

  return (
    <section
      lang={language}
      aria-labelledby="hero-title"
      className={`${styles.hero} bg-marketing-forest text-marketing-ivory`}
    >
      <div className="mx-auto flex max-w-7xl flex-col px-5 pb-10 sm:px-8 lg:min-h-[clamp(44rem,90svh,56rem)] lg:px-12 lg:pt-28">
        <div
          className={`${styles.copy} my-auto max-w-xl lg:max-w-[54%] lg:py-8`}
        >
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-marketing-wheat [&:lang(am)]:tracking-normal">
            <span className="h-px w-10 bg-current" />
            {t("Health & nutrition in Ethiopia", "ጤናና አመጋገብ በኢትዮጵያ")}
          </p>
          <h1
            id="hero-title"
            className={`${heading.className} ${styles.title} mt-5`}
          >
            {t("A little more", "ትንሽ እውቀት።")}
            <br />
            <em className="relative inline-block text-marketing-wheat">
              {t("well-informed.", "ብዙ እንክብካቤ።")}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 14"
                preserveAspectRatio="none"
                className="absolute top-full left-0 h-[0.15em] w-full fill-current"
              >
                <path d="M1 11 Q180 -8 398 8 Q400 10 393 10 Q188 1 4 14Z" />
              </svg>
            </em>
            <br />
            {t("Every single day.", "በየዕለቱ።")}
          </h1>
          <p className="mt-6 max-w-[min(46ch,100%)] lg:w-[40vw] text-base leading-relaxed sm:text-lg">
            {t(
              "Practical guidance on food and health for mothers, young women and families, from pregnancy through a child’s early years.",
              "ለእናቶች፣ ለወጣት ሴቶችና ለቤተሰቦች ከእርግዝና ጀምሮ እስከ ልጅ የመጀመሪያ ዕድሜ ድረስ ተግባራዊ የጤናና የምግብ መረጃ።",
            )}
          </p>
          <div className="mt-7 flex flex-col flex-wrap gap-3 text-sm font-semibold sm:flex-row">
            <Link
              href="/learn"
              className="group inline-flex min-h-13 items-center justify-center gap-4 rounded-lg bg-marketing-honey px-6 text-marketing-forest hover:bg-marketing-wheat"
            >
              {t("Explore free lessons", "ነፃ ትምህርቶችን ይመልከቱ")}
              <ArrowRight
                aria-hidden
                size={18}
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </Link>
            <a
              href="#mobile-app"
              className="inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-marketing-ivory/60 px-5 hover:bg-marketing-ivory/15"
            >
              <Smartphone aria-hidden size={17} />
              {t("Get the Android app", "የአንድሮይድ መተግበሪያ ያግኙ")}
            </a>
          </div>
          <p className="mt-4 text-sm text-marketing-ivory/85">
            {t(
              "Free to read in Amharic and English",
              "ነፃ ትምህርቶች በአማርኛና በእንግሊዝኛ",
            )}
          </p>
        </div>

        <div className="mt-9 flex items-end justify-between lg:mx-14 lg:mt-0">
          <a
            href="#pathways"
            className="hidden min-h-11 items-center gap-2 text-sm hover:underline lg:inline-flex"
          >
            <ArrowDown aria-hidden size={16} />{" "}
            {t("Discover more", "ተጨማሪ ይመልከቱ")}
          </a>
          <HeroFeaturedLesson />
        </div>
      </div>
    </section>
  );
}
