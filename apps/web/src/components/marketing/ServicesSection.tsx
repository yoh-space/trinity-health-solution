"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  ArrowRight,
  Heart,
  Baby,
  MessageCircle,
  Stethoscope,
  CheckCircle2,
  ShieldCheck,
  Droplets,
} from "lucide-react";
import { useMarketingLanguage } from "./MarketingLanguageContext";

function getServiceIcon(iconName?: string) {
  switch (iconName) {
    case "Heart":
      return Heart;
    case "Droplets":
      return Droplets;
    case "Baby":
      return Baby;
    case "MessageCircle":
    case "Sparkles":
      return MessageCircle;
    default:
      return Stethoscope;
  }
}

export function ServicesSection() {
  const { language, t } = useMarketingLanguage();
  const liveServices = useQuery(anyApi.services.listPublished);

  const staticServices = [
    {
      id: "lactation-support",
      badgeEn: "Maternal Health",
      badgeAm: "የእናቶች ጤና",
      titleEn: "Breastfeeding and recovery after birth",
      titleAm: "ጡት ማጥባትና ከወሊድ በኋላ እንክብካቤ",
      descriptionEn:
        "Friendly, practical help with breastfeeding, caring for yourself after birth, and feeding your baby safely when circumstances are difficult.",
      descriptionAm:
        "ለአዲስ እናቶች የተዘጋጀ ተግባራዊ ድጋፍ፡ የጡት ማጥባት አያያዝ፣ የወተት መጠንን ማሳደግ፣ የእናቶች ፈሳሽና አመጋገብ፣ እንዲሁም በአስቸጋሪ ሁኔታዎች ውስጥ ደህንነቱ የተጠበቀ የጡት ማጥባት መመሪያ።",
      featuresEn: [
        "Breastfeeding when water or supplies are limited",
        "Help with soreness, milk supply, and positioning your baby",
        "Food and fluids for breastfeeding mothers",
        "When to seek medical help after birth",
      ],
      featuresAm: [
        "በአስቸኳይ ጊዜ እና ውሃ በሌለበት አካባቢ ደህንነቱ የተጠበቀ ጡት ማጥባት",
        "የጡት መቁሰል፣ ማበጥ እና ትክክለኛ የህፃን አያያዝ ዘዴዎች",
        "የሚያጠቡ እናቶች የተመጣጠነ ምግብና ፈሳሽ አወሳሰድ",
        "አስቸኳይ ህክምና የሚያስፈልጋቸው የአራስ እናት ምልክቶች",
      ],
      ctaLabelEn: "Explore Maternal Guidance",
      ctaLabelAm: "የእናቶች መመሪያዎችን ያንብቡ",
      ctaHref: "/learn",
      icon: Heart,
      tint: "bg-[#eef6f0] text-[#1c573e]",
      border: "border-[#d8e7dc]",
    },
    {
      id: "infant-nutrition",
      badgeEn: "Child Nutrition",
      badgeAm: "የህፃናት አመጋገብ",
      titleEn: "Feeding young children with local foods",
      titleAm: "ለህፃናት ከአካባቢ ምግቦች ማዘጋጀት",
      descriptionEn:
        "Simple meal ideas with affordable local foods such as teff, barley, lentils, and eggs, plus guidance on what textures suit each age and how to prepare food safely.",
      descriptionAm:
        "በቀላሉ በጓዳ በሚገኙ የሀገር ውስጥ ምግቦች (ጤፍ፣ ገብስ፣ ምስር፣ እንቁላል) የተዘጋጁ የህፃናት ተጨማሪ ምግቦች። እንደ እድሜያቸው የሚመጥን የምግብ ልስላሴ እና የንጽህና አጠባበቅ መመሪያ።",
      featuresEn: [
        "Foods for babies and children from 6 to 24 months",
        "Meal ideas based on what you have at home",
        "Ways to add variety and help prevent anemia",
        "How to make drinking water safer at home",
      ],
      featuresAm: [
        "ለእያንዳንዱ እድሜ (ከ6 እስከ 24+ ወራት) የሚመጥን ምግብ",
        "በቤትዎ ባሉ ጥሬ እቃዎች የሚዘጋጅ የምግብ አሰራር መምረጫ",
        "የደም ማነስንና የተመጣጠነ ምግብ እጥረትን መከላከያ",
        "በቤት ውስጥ የመጠጥ ውሃን አስተማማኝ የማድረጊያ ዘዴዎች",
      ],
      ctaLabelEn: "Explore Pantry Recipes",
      ctaLabelAm: "የምግብ አሰራሮችን ይመልከቱ",
      ctaHref: "/#pantry",
      icon: Baby,
      tint: "bg-[#f9f1e8] text-[#b45d34]",
      border: "border-[#eedece]",
    },
    {
      id: "opal-assistant",
      badgeEn: "Health questions",
      badgeAm: "የጤና ጥያቄዎች",
      titleEn: "Ask Opal about health",
      titleAm: "ኦፓልን ስለ ጤና ይጠይቁ",
      descriptionEn:
        "Ask about pregnancy, breastfeeding, or caring for children. Opal shares helpful information in Amharic and English and can point you toward care when needed.",
      descriptionAm:
        "ስለ እርግዝና፣ ጡት ማጥባትና ህፃናትን ስለ መንከባከብ ይጠይቁ። ኦፓል በአማርኛና በእንግሊዝኛ መረጃ ይሰጣል፤ አስፈላጊ ሲሆንም የጤና ድጋፍ የሚያገኙበትን መንገድ ያሳያል።",
      featuresEn: [
        "Quick answers in clear, everyday language",
        "Guidance on when to seek urgent care",
        "Answers in Amharic and English",
        "Ways to contact a care team",
      ],
      featuresAm: [
        "ግልጽና ተግባራዊ መልሶች",
        "አስቸኳይ የጤና እርዳታ መቼ እንደሚያስፈልግ ያሳያል",
        "በአማርኛና በእንግሊዝኛ መልሶች",
        "ከጤና ባለሙያ ጋር የሚገናኙበትን መንገድ ያሳያል",
      ],
      ctaLabelEn: "Ask Opal Now",
      ctaLabelAm: "ኦፓልን አሁን ይጠይቁ",
      ctaHref: "/ask-opal",
      icon: MessageCircle,
      tint: "bg-[#edf3f8] text-[#2c5878]",
      border: "border-[#d8e4ef]",
    },
    {
      id: "care-consultations",
      badgeEn: "Personal support",
      badgeAm: "የባለሙያ ድጋፍ",
      titleEn: "Talk with a care team",
      titleAm: "ከጤና ባለሙያ ጋር ይነጋገሩ",
      descriptionEn:
        "Talk with Trinity’s care team or local health workers. Ask for a consultation or call us directly.",
      descriptionAm:
        "ከትሪኒቲ የእናቶች ጤና ቡድን እና ከማህበረሰብ ጤና አማካሪዎች ጋር የቀጥታ ግንኙነት። የምክክር ጥያቄዎችን ያስገቡ፣ የክትትል ቀጠሮ ይያዙ ወይም በስልክ መስመራችን በቀጥታ ይደውሉ።",
      featuresEn: [
        "Call our support team",
        "Ask for a consultation",
        "Get help from community health workers",
        "Call Ethiopia’s health hotline on 952",
      ],
      featuresAm: [
        "ለድጋፍ ቡድናችን ይደውሉ",
        "የምክክር ቀጠሮ ይጠይቁ",
        "ከማህበረሰብ ጤና ሰራተኞች ድጋፍ ያግኙ",
        "የኢትዮጵያ የጤና ስልክ መስመር 952 ላይ ይደውሉ",
      ],
      ctaLabelEn: "Book Consultation",
      ctaLabelAm: "የባለሙያ ቀጠሮ ይያዙ",
      ctaHref: "/portal/consultations/new",
      icon: Stethoscope,
      tint: "bg-[#f2eff8] text-[#5e3d7e]",
      border: "border-[#e0d8ee]",
    },
  ];

  const displayServices =
    liveServices && liveServices.length > 0
      ? liveServices.slice(0, 4).map((s: any) => ({
          id: s.slug || s._id,
          badgeEn: s.badgeEn,
          badgeAm: s.badgeAm,
          titleEn: s.categoryEn,
          titleAm: s.categoryAm,
          descriptionEn: s.taglineEn,
          descriptionAm: s.taglineAm,
          featuresEn: s.deliverablesEn,
          featuresAm: s.deliverablesAm,
          ctaLabelEn: s.primaryCtaLabelEn,
          ctaLabelAm: s.primaryCtaLabelAm,
          ctaHref: s.primaryCtaHref,
          icon: getServiceIcon(s.icon),
          tint: s.accent?.split(" border-")[0] || "bg-[#eef6f0] text-[#1c573e]",
          border: s.accent?.includes("border-")
            ? "border-" + s.accent.split("border-")[1]
            : "border-[#d8e7dc]",
        }))
      : staticServices;

  return (
    <section id="services" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#cbd8c6] bg-[#f4f7f2] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1c573e]">
            <ShieldCheck size={14} className="text-[#1c573e]" />
            <span>{t("How We Can Help", "እንዴት ልንረዳዎ እንችላለን")}</span>
          </div>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#163826] sm:text-4xl lg:text-5xl">
            {t("Support for mothers and children", "ለእናቶችና ለህፃናት ድጋፍ")}
          </h2>

          <div className="mt-5">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1c573e] hover:underline underline-offset-4"
            >
              <span>{t("See all services →", "ሁሉንም አገልግሎቶች ይመልከቱ →")}</span>
            </Link>
          </div>
        </div>

        {/* 4 Core Services Grid */}
        <div className="mt-14 grid gap-8 md:grid-cols-2">
          {displayServices.map((service: any) => {
            const Icon = service.icon;
            const features =
              language === "am" ? service.featuresAm : service.featuresEn;

            return (
              <div
                key={service.id}
                className={`group flex flex-col justify-between rounded-3xl border ${service.border} bg-[#fafcf9] p-7 shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-9`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`grid size-12 place-items-center rounded-2xl ${service.tint}`}
                    >
                      <Icon size={22} strokeWidth={2} />
                    </div>
                    <span className="rounded-full border border-[#d6e2d8] bg-white px-3 py-1 text-[11px] font-bold text-[#355742]">
                      {language === "am" ? service.badgeAm : service.badgeEn}
                    </span>
                  </div>

                  <h3 className="mt-6 text-xl font-bold tracking-tight text-[#163826] sm:text-2xl">
                    {language === "am" ? service.titleAm : service.titleEn}
                  </h3>

                  <p className="mt-3 text-xs leading-relaxed text-[#53685a] sm:text-sm">
                    {language === "am"
                      ? service.descriptionAm
                      : service.descriptionEn}
                  </p>

                  {/* Bullet points */}
                  <div className="mt-6 border-t border-[#e6eee6] pt-5">
                    <ul className="space-y-2.5">
                      {features.map((feature: string, fIdx: number) => (
                        <li
                          key={fIdx}
                          className="flex items-start gap-2.5 text-xs text-[#2c4737] sm:text-sm"
                        >
                          <CheckCircle2
                            size={16}
                            className="shrink-0 mt-0.5 text-[#1c573e]"
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <div className="mt-8 border-t border-[#e6eee6] pt-5">
                  <Link
                    href={service.ctaHref}
                    className="inline-flex items-center gap-2 font-bold text-xs text-[#1c573e] hover:text-[#123e2b] transition group-hover:translate-x-1"
                  >
                    <span>
                      {language === "am"
                        ? service.ctaLabelAm
                        : service.ctaLabelEn}
                    </span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
