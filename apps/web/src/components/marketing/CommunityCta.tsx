"use client";

import { ArrowRight, Heart, BookOpen } from "lucide-react";
import Link from "next/link";
import { useMarketingLanguage } from "./MarketingLanguageContext";

export function CommunityCta() {
  const { language, t } = useMarketingLanguage();

  return (
    <section
      id="community"
      className="scroll-mt-20 mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
    >
      <div className="relative overflow-hidden rounded-[2.5rem] bg-[#1c573e] px-7 py-12 text-white sm:px-14 sm:py-16 lg:px-20">
        <div className="pointer-events-none absolute -right-20 -top-40 size-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-4 -top-24 size-64 rounded-full border border-white/10" />

        <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#e6d8b5]">
              <Heart size={13} />
              {t("Your next step", "ቀጣይ እርምጃዎ")}
            </div>

            <h2 className="mt-4 max-w-2xl text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
              {t(
                "Start with practical health learning.",
                "ተግባራዊ የጤና ትምህርትን ይጀምሩ።",
              )}
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-[#d4e1d6] sm:text-base">
              {t(
                "Explore free lessons or connect with Trinity to learn about available care support.",
                "ነፃ ትምህርቶችን ይመልከቱ ወይም ስለሚገኘው የጤና ድጋፍ ለማወቅ ከትሪኒቲ ጋር ይገናኙ።",
              )}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3.5">
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 rounded-full bg-[#f4e6c3] px-6 py-3.5 text-xs font-bold text-[#1c573e] transition hover:bg-white"
            >
              {t("Explore Free Lessons", "ትምህርቶችን ይጀምሩ")}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>

            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 text-xs font-bold text-white transition hover:bg-white/10"
            >
              {t("Get Support", "ድጋፍ ያግኙ")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
