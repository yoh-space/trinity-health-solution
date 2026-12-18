"use client";

import Link from "next/link";
import { Intro } from "@/components/marketing/Guide";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";

export default function NutritionError({ reset }: { reset: () => void }) {
  const { t } = useMarketingLanguage();
  return (
    <div role="alert">
      <Intro
        title={t("This tool couldn’t load", "ይህ መሣሪያ አልተከፈተም")}
        copy={t(
          "Please try again in a moment. You can still use the nutrition calculator while you wait.",
          "እባክዎ ከጥቂት ጊዜ በኋላ እንደገና ይሞክሩ። እስከዚያ ድረስ የአመጋገብ ማስያውን መጠቀም ይችላሉ።",
        )}
      >
        <Link
          className="chip"
          href="/portal/consultations/new?topic=meal-planning"
        >
          {t("Request a plan from Trinity", "የምግብ ዕቅድ ከትሪኒቲ ይጠይቁ")}
        </Link>
        <button className="action" type="button" onClick={reset}>
          {t("Try again", "እንደገና ይሞክሩ")}
        </button>
        <Link className="more" href="/nutrition/calculator">
          {t("Nutrition calculator", "የአመጋገብ ማስያ")}
        </Link>
      </Intro>
    </div>
  );
}
