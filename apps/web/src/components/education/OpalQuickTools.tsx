"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Droplets,
  ChevronDown,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { NutritionCalculator } from "../nutrition/NutritionCalculator";
import { Booking } from "../marketing/Guide";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";

interface OpalQuickToolsProps {
  language: "en" | "am";
  onSelectPrompt?: (text: string) => void;
}

export function OpalQuickTools({
  language,
  onSelectPrompt,
}: OpalQuickToolsProps) {
  const am = language === "am";

  const [waterOpen, setWaterOpen] = useState(false);
  const { t } = useMarketingLanguage();
  return (
    <div className="stack">
      <div className="rounded-xl bg-marketing-ivory px-5 pb-5">
        <details className="fold">
          <summary>{t("BMI, calories & protein", "BMI፣ ካሎሪና ፕሮቲን")}</summary>
          <div>
            <NutritionCalculator compact />
          </div>
        </details>
        {[
          ["meal-plans", t("Meal planner", "የምግብ ዕቅድ")],
          ["infant-feeding", t("Infant feeding", "የህፃናት አመጋገብ")],
          ["food-composition", t("Food composition", "የምግብ ይዘት")],
          ["ncd", t("Nutrition for chronic conditions", "ለሥር የሰደደ በሽታ አመጋገብ")],
        ].map(([path, label]) => (
          <Link
            key={path}
            href={"/nutrition/" + path}
            className="flex min-h-14 items-center justify-between gap-2 border-b border-marketing-line py-3 font-medium hover:underline"
          >
            {label}
            <ArrowUpRight size={17} aria-hidden />
          </Link>
        ))}
      </div>
      <Booking />
      <a className="more" href="tel:+251988720194">
        +251 98 872 0194
      </a>
      {/* 3. Safe Drinking Water Protocol */}
      <section className="rounded-3xl border border-marketing-line bg-marketing-canvas p-5 shadow-xs">
        <button
          type="button"
          aria-expanded={waterOpen}
          onClick={() => setWaterOpen(!waterOpen)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-marketing-sage text-marketing-primary">
              <Droplets size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-marketing-forest">
                {am ? "አስተማማኝ የመጠጥ ውሃ ፕሮቶኮል" : "Safe Drinking Water Guide"}
              </h3>
              <p className="text-sm text-marketing-muted">
                {am
                  ? "የውሃ ማጣራትና አያያዝ ዘዴዎች"
                  : "3-step household purification checklist"}
              </p>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`text-marketing-muted transition-transform duration-200 ${
              waterOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {waterOpen && (
          <div className="mt-4 border-t border-marketing-line pt-3 space-y-2 text-xs">
            <div className="flex items-start gap-2 text-sm text-marketing-muted leading-relaxed">
              <CheckCircle2
                size={14}
                className="text-marketing-primary shrink-0 mt-0.5"
              />
              <span>
                {am
                  ? "ውሃውን ቢያንስ ለ 1 ደቂቃ ያህል በከፍተኛ ሙቀት ማፍላት።"
                  : "Rolling boil for at least 1 continuous minute to kill waterborne pathogens."}
              </span>
            </div>

            <div className="flex items-start gap-2 text-sm text-marketing-muted leading-relaxed">
              <CheckCircle2
                size={14}
                className="text-marketing-primary shrink-0 mt-0.5"
              />
              <span>
                {am
                  ? "የተጣራውን ውሃ ንጹህና ክዳን ባለው እቃ ውስጥ ማከማቸት።"
                  : "Store cooled water in a clean, sanitized, covered container with a narrow dispensing tap or ladle."}
              </span>
            </div>

            <div className="flex items-start gap-2 text-sm text-marketing-muted leading-relaxed">
              <CheckCircle2
                size={14}
                className="text-marketing-primary shrink-0 mt-0.5"
              />
              <span>
                {am
                  ? "እጅዎን ከውሃው እቃ ውስጥ እንዳይነኩ ጥንቃቄ ማድረግ።"
                  : "Never dip unwashed cups or hands directly into drinking containers."}
              </span>
            </div>

            {onSelectPrompt && (
              <button
                type="button"
                onClick={() =>
                  onSelectPrompt(
                    am
                      ? "በቤት ውስጥ የመጠጥ ውሃን እንዴት አስተማማኝ ማድረግ ይቻላል?"
                      : "How do I make drinking water safe for my family?",
                  )
                }
                className="w-full text-center py-2 text-xs font-bold text-marketing-primary hover:underline"
              >
                {am ? "ስለ ውሃ ንጽህና ኦፓልን ጠይቁ →" : "Ask Opal about water safety →"}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
