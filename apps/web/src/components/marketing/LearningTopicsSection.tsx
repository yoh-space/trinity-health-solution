"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { learningTopics } from "./marketingContent";
import { useMarketingLanguage } from "./MarketingLanguageContext";

const images: Record<string, string> = {
  "home-food-safety": "kitchen-meal.jpg",
  "pregnancy-nutrition-variety": "pregnancy-plate.jpg",
  "child-complementary-feeding": "child-feeding.jpg",
};

export function LearningTopicsSection() {
  const { language, t } = useMarketingLanguage();
  return (
    <section id="learning" lang={language} className="bg-marketing-ivory">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-2xl">
            {t(
              "Practical answers for everyday health.",
              "ለዕለታዊ ጤና ተግባራዊ መልሶች።",
            )}
          </h2>
          <Link
            href="/learn"
            className="inline-flex items-center gap-2 py-3 font-semibold text-marketing-primary hover:underline"
          >
            {t("View all lessons", "ሁሉንም ትምህርቶች ይመልከቱ")}{" "}
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <div className="mt-8 grid gap-9 md:grid-cols-3 md:gap-6">
          {learningTopics.map((topic) => (
            <article key={topic.slug}>
              <Link className="group block" href={`/learn/${topic.slug}`}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                  <Image
                    fill
                    src={`/images/${images[topic.slug]}`}
                    alt=""
                    sizes="(max-width:767px) 100vw, 33vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                  />
                </div>
                <p className="mt-5 text-sm text-marketing-muted">
                  {t("Lesson", "ትምህርት")} {topic.number} ·{" "}
                  {t("3 min read", "የ3 ደቂቃ ንባብ")}
                </p>
                <h3 className="mt-2 flex justify-between gap-3 text-xl font-semibold group-hover:underline underline-offset-4">
                  {t(topic.titleEn, topic.titleAm)}{" "}
                  <ArrowRight className="mt-1 shrink-0" aria-hidden size={20} />
                </h3>
                <p className="mt-2 leading-relaxed text-marketing-muted">
                  {t(topic.descriptionEn, topic.descriptionAm)}
                </p>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
