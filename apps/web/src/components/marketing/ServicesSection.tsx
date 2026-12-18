"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  ArrowRight,
  Heart,
  Baby,
  MessageCircle,
  Stethoscope,
  Plus,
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
    },
    {
      id: "infant-nutrition",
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
      ctaLabelEn: "Read about feeding your child",
      ctaLabelAm: "ስለ ህፃናት አመጋገብ ያንብቡ",
      ctaHref: "/learn/child-complementary-feeding",
      icon: Baby,
    },
    {
      id: "opal-assistant",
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
    },
    {
      id: "care-consultations",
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
    },
  ];

  const displayServices =
    liveServices && liveServices.length > 0
      ? liveServices.slice(0, 4).map((s: any) => ({
          id: s.slug || s._id,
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
        }))
      : staticServices;

  return (
    <section
      id="services"
      lang={language}
      className="mx-auto grid max-w-7xl items-start gap-10 px-5 sm:px-8 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:px-12"
    >
      <div>
        <h2>{t("Support for mothers and children", "ለእናቶችና ለህፃናት ድጋፍ")}</h2>
        <Image
          src="/images/health-worker-consultation.jpg"
          width={720}
          height={480}
          sizes="(min-width:1024px) 40vw, 100vw"
          alt=""
          className="mt-8 aspect-[16/10] w-full rounded-xl object-cover"
        />
      </div>
      <div>
        {displayServices.map(
          (service: (typeof staticServices)[number], index: number) => {
            const Icon = service.icon;
            const features =
              language === "am" ? service.featuresAm : service.featuresEn;
            return (
              <details
                key={service.id}
                name="support"
                open={index === 0}
                className="group border-b border-marketing-line"
              >
                <summary className="flex items-center gap-4 py-6 text-lg font-semibold hover:text-marketing-primary sm:text-xl">
                  <Icon
                    aria-hidden
                    strokeWidth={1.6}
                    className="shrink-0 text-marketing-primary"
                  />
                  {t(service.titleEn, service.titleAm)}
                  <Plus
                    aria-hidden
                    className="ml-auto shrink-0 group-open:rotate-45 motion-safe:transition-transform"
                  />
                </summary>
                <div className="pb-6 leading-relaxed text-marketing-muted sm:pl-10">
                  <p>{t(service.descriptionEn, service.descriptionAm)}</p>
                  <ul className="my-4 list-disc space-y-2 pl-5 text-sm">
                    {features?.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <Link
                    href={service.ctaHref}
                    className="inline-flex items-center gap-2 py-2 font-semibold text-marketing-primary hover:underline"
                  >
                    {t(service.ctaLabelEn, service.ctaLabelAm)}{" "}
                    <ArrowRight aria-hidden size={18} />
                  </Link>
                </div>
              </details>
            );
          },
        )}
        <Link
          href="/services"
          className="mt-6 inline-flex items-center gap-3 rounded-lg bg-marketing-primary px-5 py-3 font-semibold text-marketing-ivory hover:bg-marketing-forest"
        >
          {t("See all services", "ሁሉንም አገልግሎቶች ይመልከቱ")}{" "}
          <ArrowRight aria-hidden size={18} />
        </Link>
      </div>
    </section>
  );
}
