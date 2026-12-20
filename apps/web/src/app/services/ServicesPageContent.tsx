"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  Heart,
  Baby,
  MessageCircle,
  Stethoscope,
  PhoneCall,
  ArrowRight,
  Droplets,
  Video,
  MapPin,
} from "lucide-react";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { serviceAnchors } from "@/components/marketing/marketingNavigation";
import { Guide, Intro, Booking } from "@/components/marketing/Guide";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";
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

function ServicesInner() {
  const { language, t } = useMarketingLanguage();
  const liveServices = useQuery(anyApi.services.listPublished);

  const staticServiceCategories = [
    {
      id: serviceAnchors.maternal,
      badgeEn: "Clinical Pillar 1",
      badgeAm: "ክሊኒካል ምሰሶ 1",
      categoryEn: "Preconception & Antenatal Care (ANC)",
      categoryAm: "የቅድመ እርግዝና እና የቅድመ ወሊድ ክትትል (ANC)",
      taglineEn:
        "Comprehensive trimester-by-trimester monitoring and early risk screening aligned with the Ethiopian MoH 2022 ANC Guideline.",
      taglineAm:
        "በኢትዮጵያ ጤና ጥበቃ 2022 ANC መመሪያ መሰረት የተዘጋጀ የሦስትዮሽ ክትትል እና የቅድመ ስጋት ምርመራ።",
      icon: Stethoscope,

      deliverablesEn: [
        "Trimester milestones: blood pressure, gestational diabetes & pre-eclampsia screening",
        "Iron, folic acid, and calcium supplementation schedule guidance",
        "Individualized birth preparedness and emergency complication readiness (BPCR)",
        "Preconception screening for maternal nutrition, anemia, and underlying health factors",
      ],
      deliverablesAm: [
        "የእርግዝና ደረጃዎች ክትትል፡ የደም ግፊት፣ የስኳር እና የቅድመ-ኤክላምፕሲያ ምርመራ",
        "የአይረን፣ ፎሊክ አሲድ እና ካልሲየም ማሟያዎችን በትክክል የመውሰድ መመሪያ",
        "የወሊድ ዝግጅት እና ድንገተኛ ችግሮችን አስቀድሞ የማወቅ እቅድ (BPCR)",
        "የቅድመ እርግዝና የተመጣጠነ ምግብና የደም ማነስ ምርመራ",
      ],
      guidelineEn:
        "Ethiopian National Antenatal Care Guideline 2022 & Preconception Care 2024",
      guidelineAm: "የኢትዮጵያ ብሄራዊ የቅድመ ወሊድ (2022) እና የቅድመ እርግዝና (2024) መመሪያዎች",
      primaryCta: {
        labelEn: "Request prenatal care",
        labelAm: "የቅድመ ወሊድ ምክክር ይጠይቁ",
        href: "/portal/consultations/new",
      },
    },
    {
      id: serviceAnchors.breastfeeding,
      badgeEn: "Clinical Pillar 2",
      badgeAm: "ክሊኒካል ምሰሶ 2",
      categoryEn: "Lactation Specialty & Infant Feeding in Emergencies",
      categoryAm: "የጡት ማጥባት ባለሙያ እና የአስቸኳይ ጊዜ ህፃናት አመጋገብ",
      taglineEn:
        "Lactation support covering latching mechanics, low supply, safe relactation, and emergency infant feeding where water and privacy are limited.",
      taglineAm:
        "የጡት ማጥባት አያያዝ፣ የወተት እጥረት፣ እንዲሁም ንጹህ ውሃ በሌለበት አስቸኳይ ጊዜ ህፃናትን ደህንነቱ በተጠበቀ መንገድ የመመገብ ድጋፍ።",
      icon: Heart,

      deliverablesEn: [
        "Immediate initiation within 1 hour of birth and exclusive breastfeeding for 6 months",
        "Overcoming latch pain, mastitis, nipple cracks, and milk transfer difficulties",
        "Emergency infant feeding (IYCF-E): Safe cup feeding, relactation, and non-formula protocols",
        "Complementary weaning starting at 6 months with culturally familiar Ethiopian foods",
      ],
      deliverablesAm: [
        "ህፃኑ በተወለደ በአንድ ሰዓት ውስጥ ማጥባት መጀመር እና እስከ 6 ወር ያለ ተጨማሪ ምግብ ማጥባት",
        "የጡት መቁሰል፣ ማበጥ እና ትክክለኛ የህፃን አያያዝ ቴክኒኮች",
        "በአስቸኳይ ጊዜ ደህንነቱ የተጠበቀ የህፃናት አመጋገብ (IYCF-E) እና በጽዋ የመመገብ ዘዴ",
        "ከ6 ወር ጀምሮ በሀገር ውስጥ ምግቦች የሚጀመር ተጨማሪ ምግብ (Weaning)",
      ],
      guidelineEn:
        "WHO & Ethiopian National Infant and Young Child Feeding (IYCF) Protocols",
      guidelineAm: "የዓለም ጤና ድርጅት እና የኢትዮጵያ ብሔራዊ የህፃናት አመጋገብ (IYCF) ፕሮቶኮል",
      primaryCta: {
        labelEn: "Request breastfeeding support",
        labelAm: "የጡት ማጥባት ምክክር ይጠይቁ",
        href: "/portal/consultations/new",
      },
    },
    {
      id: serviceAnchors.child,
      badgeEn: "Clinical Pillar 3",
      badgeAm: "ክሊኒካል ምሰሶ 3",
      categoryEn: "Household WASH & Child Infection Defense",
      categoryAm: "የቤት ውስጥ ንጽህና (WASH) እና የህፃናት ኢንፌክሽን መከላከያ",
      taglineEn:
        "Protecting infants and mothers from waterborne diarrheal disease and environmental enteropathy through actionable, low-cost household water safety.",
      taglineAm:
        "ህፃናትን ከተቅማጥ እና ከውሃ ወለድ በሽታዎች ለመጠበቅ የሚረዱ ዝቅተኛ ወጪ ያላቸው አስተማማኝ የቤት ውስጥ የውሃ ማከሚያ ዘዴዎች።",
      icon: Droplets,

      deliverablesEn: [
        "Safe household water treatment: Chlorination (Water Guard), boiling, and solar disinfection",
        "Safe narrow-mouth storage practices to prevent recontamination in the home",
        "Newborn cord care, hand hygiene at critical moments, and clean feeding utensil prep",
        "Diarrhea dehydration oral rehydration therapy (ORT) & zinc supplementation protocols",
      ],
      deliverablesAm: [
        "የቤት ውስጥ ውሃን የማከም ዘዴዎች፡ ዋተር ጋርድ (ክሎሪን)፣ ማፍላት እና የጸሀይ ብርሃን ዘዴ",
        "ውሃ በድጋሚ እንዳይበከል በጠባብ አፍ ባላቸው ንጹህ እቃዎች የመያዝ ጥንቃቄ",
        "የእንብርት እንክብካቤ፣ በእጅ መታጠብ የሚደረግ የንጽህና ጥበቃ እና የምግብ እቃዎች ንጽህና",
        "ለተቅማጥ ህመም የሚሰጥ የአፍ ድርቀት መከላከያ (ORT) እና ዚንክ አሰጣጥ",
      ],
      guidelineEn:
        "UNICEF & MoH Household Water Quality and Child Survival Standards",
      guidelineAm: "የዩኒሴፍ እና የጤና ጥበቃ የቤት ውስጥ ውሃ ንጽህና እና የህፃናት ህልውና መስፈርቶች",
      primaryCta: {
        labelEn: "Consult Hygiene Guidance",
        labelAm: "የንጽህና መመሪያዎችን ይጠይቁ",
        href: "/ask-opal",
      },
    },
    {
      id: "postnatal-maternal-wellness",
      badgeEn: "Clinical Pillar 4",
      badgeAm: "ክሊኒካል ምሰሶ 4",
      categoryEn: "Postnatal Recovery & Maternal Mental Wellness",
      categoryAm: "የአራስ እናቶች ማገገሚያ እና አዕምሯዊ ደህንነት",
      taglineEn:
        "Targeted support during the critical fourth trimester: postpartum recovery, pelvic floor wellness, emotional health, and spacing consultations.",
      taglineAm:
        "ከወሊድ በኋላ ባሉት ወሳኝ ሳምንታት ውስጥ የሚሰጥ የአራስ እናት አካላዊ ማገገሚያ፣ ስነ-ልቦናዊ ድጋፍ እና የወሊድ መከላከያ ምክክር።",
      icon: Baby,

      deliverablesEn: [
        "Routine 6-week postnatal checkup triage and maternal healing assessments",
        "Postpartum depression and anxiety screening with compassionate counseling",
        "Postpartum family planning (PPFP) and safe spacing guidance",
        "Nutrient replenishment guidance for mothers recovering from blood loss during delivery",
      ],
      deliverablesAm: [
        "የ6ኛ ሳምንት የአራስ እናት የጤና ምርመራ እና የፈውስ ክትትል",
        "የወሊድ ድህረ-ድብርት እና ጭንቀት ቅድመ-ምርመራ ከስነ-ልቦናዊ ድጋፍ ጋር",
        "ከወሊድ በኋላ የሚደረግ የቤተሰብ ምጣኔ (PPFP) እና የእርግዝና ማራራቂያ ዘዴዎች",
        "በወሊድ ጊዜ ደም ለፈሰሳቸው እናቶች የሚደረግ የተመጣጠነ ምግብ ማካካሻ",
      ],
      guidelineEn:
        "Ethiopian National Guideline for Family Planning Services & Postnatal Protocols",
      guidelineAm: "የኢትዮጵያ ብሄራዊ የቤተሰብ ምጣኔ እና የአራስ እናቶች ክትትል መመሪያ",
      primaryCta: {
        labelEn: "Request postnatal review",
        labelAm: "የአራስ ክትትል ምክክር ይጠይቁ",
        href: "/portal/consultations/new",
      },
    },
  ];

  const deliveryModes = [
    {
      titleEn: "Virtual Telemedicine",
      titleAm: "የኦንላይን የቪዲዮ/ስልክ ምክክር",
      descEn:
        "Direct one-on-one video or audio consultations from home via Trinity Client Portal. Ideal for mothers with young infants.",
      descAm: "ከልጅዎ ጋር በቤትዎ ሆነው በቀጥታ በቪዲዮ ወይም በስልክ ከጤና ባለሙያ ጋር የሚደረግ የግል ምክክር።",
      icon: Video,
      badge: "Available Nationally & Diaspora",
    },
    {
      titleEn: "Partner Clinic Network",
      titleAm: "የአጋር ክሊኒኮች አውታረ መረብ",
      descEn:
        "In-person physical examination, ultrasound checkups, and lab screenings through partner health facilities.",
      descAm:
        "በአካል ወደ አጋር ጤና ጣቢያዎችና ክሊኒኮች በመሄድ የሚደረግ የአልትራሳውንድ፣ የላብራቶሪ እና የአካል ምርመራ።",
      icon: MapPin,
      badge: "Bahir Dar & Regions",
    },
    {
      titleEn: "Community Health Extension",
      titleAm: "የማህበረሰብ ጤና ኤክስቴንሽን",
      descEn:
        "Field-level visits and offline educational modules carried by trained Community Health Extension Workers (HEWs).",
      descAm: "በሰለጠኑ የጤና ኤክስቴንሽን ሰራተኞች የሚደረግ የቤት ለቤት ጉብኝት እና የትምህርት ድጋፍ።",
      icon: Stethoscope,
      badge: "Grassroots Outreach",
    },
  ];

  const displayServices: typeof staticServiceCategories =
    liveServices && liveServices.length > 0
      ? liveServices.map((s: any) => ({
          id: s.slug || s._id,
          badgeEn: s.badgeEn,
          badgeAm: s.badgeAm,
          categoryEn: s.categoryEn,
          categoryAm: s.categoryAm,
          taglineEn: s.taglineEn,
          taglineAm: s.taglineAm,
          deliverablesEn: s.deliverablesEn,
          deliverablesAm: s.deliverablesAm,
          guidelineEn: s.guidelineEn,
          guidelineAm: s.guidelineAm,
          icon: getServiceIcon(s.icon),

          primaryCta: {
            labelEn: s.primaryCtaLabelEn,
            labelAm: s.primaryCtaLabelAm,
            href: s.primaryCtaHref,
          },
        }))
      : staticServiceCategories;

  useEffect(() => {
    const reveal = () => {
      const node = document.getElementById(location.hash.slice(1));
      if (node instanceof HTMLDetailsElement) {
        node.open = true;
        node.scrollIntoView({ block: "start" });
      }
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [liveServices]);
  return (
    <>
      <Intro
        title={t("Care at every stage.", "በእያንዳንዱ ደረጃ እንክብካቤ።")}
        copy={t(
          "Explore pregnancy care, breastfeeding support and everyday guidance for your family. Choose a service to see what to expect.",
          "የእርግዝና ክትትል፣ የጡት ማጥባት ድጋፍና የቤተሰብ ጤና ምክር ያግኙ። ዝርዝሩን ለማየት አገልግሎት ይምረጡ።",
        )}
        image="health-worker-consultation.jpg"
      >
        <Booking />
        <Link className="more" href="/ask-opal">
          {t("Ask Opal", "ኦፓልን ይጠይቁ")}
        </Link>
      </Intro>
      <div className="wrap grid items-start gap-8 lg:grid-cols-[2fr_3fr]">
        <div className="stack lg:sticky lg:top-28">
          <h2>{t("How can we help?", "እንዴት ልንርዳዎት?")}</h2>
          <a href="tel:+251988720194" className="row">
            <PhoneCall size={18} />
            +251 98 872 0194
          </a>
          <a href="tel:952">
            {t("National health hotline", "ብሔራዊ የጤና ስልክ")} · 952
          </a>
        </div>
        <div>
          {Object.values(serviceAnchors)
            .filter((id) => !displayServices.some((s) => s.id === id))
            .map((id) => (
              <span id={id} key={id} className="block scroll-mt-24" />
            ))}
          {displayServices.map((s, i) => (
            <details
              key={s.id}
              id={s.id}
              name="care"
              className="fold"
              open={i === 0}
            >
              <summary>
                <span className="flex items-center gap-4 text-xl">
                  <s.icon className="shrink-0" strokeWidth={1.5} />
                  {t(s.categoryEn, s.categoryAm)}
                </span>
              </summary>
              <div className="stack pt-3 sm:pl-10">
                <p>{t(s.taglineEn, s.taglineAm)}</p>
                <ul className="list-disc space-y-2 pl-4 text-marketing-muted">
                  {(language === "am"
                    ? s.deliverablesAm
                    : s.deliverablesEn
                  ).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <small>{t(s.guidelineEn, s.guidelineAm)}</small>
                <Link
                  className="more justify-self-start"
                  href={
                    s.primaryCta.href === "/portal/consultations/new"
                      ? [
                          serviceAnchors.maternal,
                          serviceAnchors.breastfeeding,
                          "postnatal-maternal-wellness",
                        ].includes(s.id)
                        ? s.primaryCta.href + "?topic=maternal"
                        : s.id === serviceAnchors.child
                          ? s.primaryCta.href + "?topic=wash"
                          : s.primaryCta.href
                      : s.primaryCta.href
                  }
                >
                  {t(s.primaryCta.labelEn, s.primaryCta.labelAm)}{" "}
                  <ArrowRight size={17} />
                </Link>
              </div>
            </details>
          ))}
          <details className="fold" name="care">
            <summary className="text-xl">
              {t("Nutrition and meal planning", "አመጋገብና የምግብ ዕቅድ")}
            </summary>
            <div className="row">
              <Link className="more" href="/nutrition/ncd">
                {t("NCD guidance", "የአመጋገብ ምክር")}
              </Link>
              <Link className="more" href="/nutrition/infant-feeding">
                {t("Child feeding", "የህፃናት አመጋገብ")}
              </Link>
              <Link className="more" href="/nutrition/meal-plans">
                {t("Meal plans", "የምግብ ዕቅድ")}
              </Link>
            </div>
          </details>
        </div>
      </div>
      <div className="bg-marketing-sage">
        <div className="wrap stack">
          <h2>{t("Ways to receive care", "እንክብካቤ የሚያገኙባቸው መንገዶች")}</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {deliveryModes.map((m) => (
              <div key={m.titleEn} className="stack">
                <m.icon />
                <h3>{t(m.titleEn, m.titleAm)}</h3>
                <p>{t(m.descEn, m.descAm)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap">
        <h2>{t("Before your visit", "ከቀጠሮዎ በፊት")}</h2>
        <details className="fold">
          <summary>
            {t("How do I request a consultation?", "ምክክር እንዴት ልጠይቅ?")}
          </summary>
          <div>
            {t(
              "Sign in, choose the care you need and submit a request. Check My Appointments for confirmation.",
              "ወደ መለያዎ ይግቡ፣ አገልግሎት ይምረጡና ጥያቄዎን ያቅርቡ። ማረጋገጫውን በቀጠሮ ክፍል ይመልከቱ።",
            )}
          </div>
        </details>
        <details className="fold">
          <summary>
            {t("Can I speak to someone first?", "በቅድሚያ ማነጋገር እችላለሁ?")}
          </summary>
          <div>
            <a href="tel:+251988720194" className="more">
              +251 98 872 0194
            </a>
          </div>
        </details>
        <div className="mt-8">
          <Booking />
        </div>
      </div>
    </>
  );
}
export function ServicesPageContent() {
  return (
    <Guide>
      <ServicesInner />
    </Guide>
  );
}
