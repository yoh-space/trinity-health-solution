"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Intro } from "../marketing/Guide";
import { marketingNavigation } from "../marketing/marketingNavigation";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
export function NutritionHub() {
  const { t } = useMarketingLanguage();
  const tools = marketingNavigation(t).find(
    (link) => link.id === "nutrition",
  )!.items!;
  return (
    <>
      <Intro
        title={t("Start with what’s on your plate.", "በማዕድዎ ካለው ይጀምሩ።")}
        copy={t(
          "Measure a family recipe, compare foods or explore feeding guidance for your child’s age.",
          "የቤተሰብ ምግብ ይዘትን ይለኩ፣ ምግቦችን ያወዳድሩ ወይም ለልጅዎ ዕድሜ የሚስማማ ምክር ያግኙ።",
        )}
        image="kitchen-meal.jpg"
      >
        <Link className="action" href="/nutrition/meal-plans">
          {t("Plan meals", "ምግብ ያቅዱ")}
        </Link>
        <Link className="more" href="/nutrition/calculator">
          {t("Estimate my needs", "ፍላጎቴን አስላ")}
        </Link>
      </Intro>
      <div className="wrap grid gap-x-10 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
        {tools.slice(1).map(({ href, icon: Icon, label, detail }) => (
          <Link
            key={href}
            href={href}
            className="group stack border-t border-marketing-line py-5 hover:border-marketing-primary"
          >
            <div className="row justify-between text-marketing-primary">
              <Icon strokeWidth={1.5} size={30} />
              <ArrowUpRight className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-1" />
            </div>
            <h3>{label}</h3>
            <p>{detail}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
