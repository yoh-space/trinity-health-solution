"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { learningTopics } from "./marketingContent";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import styles from "./MarketingHero.module.css";

export function HeroFeaturedLesson() {
  const { t } = useMarketingLanguage();
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const topic = learningTopics[index];
  const count = learningTopics.length;

  function move(step: number) {
    setIndex((current) => (current + step + count) % count);
  }

  return (
    <aside
      aria-label={t("Featured lessons", "ተመራጭ ትምህርቶች")}
      className="w-full touch-pan-y touch-pinch-zoom border-t border-marketing-ivory/45 pt-3 lg:w-[24rem]"
      onTouchStart={(event) => {
        start.current =
          event.touches.length === 1 ? event.touches[0].clientX : null;
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
      onTouchEnd={(event) => {
        if (start.current === null) return;
        const delta = event.changedTouches[0].clientX - start.current;
        start.current = null;
        if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-marketing-wheat [&:lang(am)]:tracking-normal">
          {t("Featured lesson", "ተመራጭ ትምህርት")}
        </p>
        <div className="flex items-center text-sm tabular-nums">
          <button
            type="button"
            aria-label={t("Previous lesson", "ያለፈው ትምህርት")}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <span aria-hidden>
            {topic.number} / {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label={t("Next lesson", "ቀጣዩ ትምህርት")}
            onClick={() => move(1)}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <Link
          href={`/learn/${topic.slug}`}
          className="flex min-h-14 items-center justify-between gap-2 text-lg font-semibold hover:underline"
        >
          <span key={topic.slug} className={styles.lesson}>
            {t(topic.titleEn, topic.titleAm)}
          </span>
          <ArrowUpRight aria-hidden className="shrink-0" />
        </Link>
      </div>
    </aside>
  );
}
