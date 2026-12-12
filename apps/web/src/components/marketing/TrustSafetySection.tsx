"use client";

import { BookOpenCheck, Languages, ShieldCheck } from "lucide-react";
import { useMarketingLanguage } from "./MarketingLanguageContext";

const assurances = [
  {
    icon: BookOpenCheck,
    titleEn: "Learning, not diagnosis",
    titleAm: "ትምህርት እንጂ ምርመራ አይደለም",
    detailEn:
      "Trinity shares general health education and does not replace a qualified health professional.",
    detailAm: "ትሪኒቲ አጠቃላይ የጤና ትምህርት ይሰጣል፤ የጤና ባለሙያን አይተካም።",
  },
  {
    icon: ShieldCheck,
    titleEn: "Grounded in health guidance",
    titleAm: "በጤና መመሪያዎች ላይ የተመሰረተ",
    detailEn:
      "Educational materials are developed with health educators and referenced public-health guidance.",
    detailAm: "የትምህርት ይዘቶች ከጤና አስተማሪዎች ጋር እና ከህዝብ ጤና መመሪያዎች በመነሳት ይዘጋጃሉ።",
  },
  {
    icon: Languages,
    titleEn: "In Amharic and English",
    titleAm: "በአማርኛ እና በእንግሊዝኛ",
    detailEn:
      "Choose the language that makes health information easier to understand and use.",
    detailAm: "የጤና መረጃን ለመረዳትና ለመጠቀም የሚያመችዎትን ቋንቋ ይምረጡ።",
  },
];

export function TrustSafetySection() {
  const { language, t } = useMarketingLanguage();

  return (
    <section className="border-y border-[#dfe7dc] bg-[#f1f4ed] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a7550]">
            {t("Clear, careful health learning", "ግልጽና በጥንቃቄ የቀረበ የጤና ትምህርት")}
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#193b2d] sm:text-3xl">
            {t(
              "Information you can use, with clear limits.",
              "ሊጠቀሙበት የሚችሉት መረጃ፣ ግልጽ ወሰን ያለው።",
            )}
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {assurances.map(
            ({ icon: Icon, titleEn, titleAm, detailEn, detailAm }) => (
              <article
                key={titleEn}
                className="rounded-2xl border border-[#dce5d9] bg-white p-5 sm:p-6"
              >
                <Icon size={20} className="text-[#1c573e]" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-bold text-[#1e3c2c]">
                  {language === "am" ? titleAm : titleEn}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#5f7063]">
                  {language === "am" ? detailAm : detailEn}
                </p>
              </article>
            ),
          )}
        </div>

        <p className="mx-auto mt-5 max-w-4xl text-center text-xs leading-5 text-[#647468]">
          {t(
            "If you have urgent or severe symptoms, seek in-person medical care or contact local emergency services.",
            "አስቸኳይ ወይም ከባድ ምልክቶች ካሉ በአካል የሚሰጥ የህክምና እርዳታ ይፈልጉ ወይም የአካባቢዎን የአደጋ ጊዜ አገልግሎት ያነጋግሩ።",
          )}
        </p>
      </div>
    </section>
  );
}
