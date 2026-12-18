"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { audiencePathways } from "./marketingContent";
import { useMarketingLanguage } from "./MarketingLanguageContext";

export function AudiencePathways() {
  const { language, t } = useMarketingLanguage();
  return (
    <section
      id="pathways"
      lang={language}
      className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"
    >
      <h2>{t("Where would you like to start?", "ከየት መጀመር ይፈልጋሉ?")}</h2>
      <div className="mt-8 grid gap-x-10 md:grid-cols-3">
        {audiencePathways.map(
          ({
            id,
            icon: Icon,
            ctaHref,
            titleEn,
            titleAm,
            descriptionEn,
            descriptionAm,
          }) => (
            <Link
              key={id}
              href={ctaHref}
              className="group flex flex-col gap-3 border-t border-marketing-line py-5 hover:border-marketing-primary"
            >
              <div className="flex items-center justify-between text-marketing-primary">
                <Icon aria-hidden strokeWidth={1.5} size={28} />
                <ArrowUpRight
                  aria-hidden
                  className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1 motion-safe:group-hover:-translate-y-1"
                />
              </div>
              <h3 className="text-xl font-semibold">{t(titleEn, titleAm)}</h3>
              <p className="leading-relaxed text-marketing-muted">
                {t(descriptionEn, descriptionAm)}
              </p>
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
