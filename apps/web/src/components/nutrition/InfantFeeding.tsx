"use client";
import { useInputs } from "./ProfileService";

import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";

const ageBands = [
  {
    id: "under6m",
    label: "Birth to under 6 months",
    labelAm: "ከተወለደ እስከ 6 ወር በታች",
  },
  { id: "6to8m", label: "6–8 months", labelAm: "6–8 ወር" },
  { id: "9to11m", label: "9–11 months", labelAm: "9–11 ወር" },
  { id: "12to23m", label: "12–23 months", labelAm: "12–23 ወር" },
  { id: "2to5y", label: "24–59 months", labelAm: "24–59 ወራት" },
] as const;

type InfantPlan = {
  _id: string;
  ageBand: (typeof ageBands)[number]["id"];
  title: string;
  titleAm: string;
  summary: string;
  summaryAm: string;
  feedingFrequency: string[];
  feedingFrequencyAm: string[];
  textureGuidance: string[];
  textureGuidanceAm: string[];
  exampleFoods: string[];
  exampleFoodsAm: string[];
  avoidOrLimit: string[];
  avoidOrLimitAm: string[];
  foodGroupGuidance: string[];
  foodGroupGuidanceAm: string[];
  allergenGuidance: string[];
  safetyWarnings: string[];
  safetyWarningsAm: string[];
  referralTriggers: string[];
  referralTriggersAm: string[];
  version: string;
};

import { useState } from "react";
import { getInfantAgeBand } from "@trinity/nutrition";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { Booking, Intro } from "../marketing/Guide";

export function InfantFeeding() {
  const { t, language } = useMarketingLanguage();
  const { birthDate } = useInputs();
  const [initial] = useState(() => {
    if (!birthDate) return undefined;
    try {
      const today = new Date(),
        cutoff = new Date(today);
      cutoff.setUTCFullYear(today.getUTCFullYear() - 5);
      if (birthDate <= cutoff.toISOString().slice(0, 10)) return null;
      return getInfantAgeBand(birthDate, today);
    } catch {
      return null;
    }
  });
  const [band, setBand] = useState<InfantPlan["ageBand"] | undefined>(
    initial ?? undefined,
  );
  const [date, setDate] = useState(birthDate ?? "");
  const [invalid, setInvalid] = useState(initial === null);
  const plans = useQuery(
    anyApi.nutrition.listApprovedInfantPlans,
    band && !invalid ? { ageBand: band } : "skip",
  ) as InfantPlan[] | undefined;
  const plan = plans?.find((p) => p.ageBand === band);
  const am = language === "am";
  function choose(value: string) {
    setDate(value);
    setInvalid(false);
    if (!value) return setBand(undefined);
    try {
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setUTCFullYear(today.getUTCFullYear() - 5);
      if (value <= cutoff.toISOString().slice(0, 10)) throw Error();
      setBand(getInfantAgeBand(value, today));
    } catch {
      setInvalid(true);
    }
  }
  const sections: Array<[string, string[]]> = plan
    ? [
        [
          t("Feeding frequency", "የመመገቢያ ድግግሞሽ"),
          am ? plan.feedingFrequencyAm : plan.feedingFrequency,
        ],
        [
          t("Texture", "የምግብ ወጥነት"),
          am ? plan.textureGuidanceAm : plan.textureGuidance,
        ],
        [
          t("Example foods", "የምግብ ምሳሌዎች"),
          am ? plan.exampleFoodsAm : plan.exampleFoods,
        ],
        [
          t("Food groups", "የምግብ ምድቦች"),
          am ? plan.foodGroupGuidanceAm : plan.foodGroupGuidance,
        ],
        [t("Allergy guidance", "የአለርጂ ምክር (በእንግሊዝኛ)"), plan.allergenGuidance],
        [
          t("Avoid or limit", "የሚወገዱ ወይም የሚቀነሱ"),
          am ? plan.avoidOrLimitAm : plan.avoidOrLimit,
        ],
        [
          t("Safety", "ደህንነት"),
          am ? plan.safetyWarningsAm : plan.safetyWarnings,
        ],
        [
          t("When to seek help", "መቼ እርዳታ መጠየቅ እንዳለብዎ"),
          am ? plan.referralTriggersAm : plan.referralTriggers,
        ],
      ]
    : [];
  return (
    <>
      <Intro
        image={
          band === "under6m" || invalid
            ? "maternal-care-hero.png"
            : "child-feeding.jpg"
        }
        portrait={band === "under6m" || invalid}
        title={t("Feeding through the early years.", "የሕፃናት አመጋገብ።")}
        copy={t(
          "Choose a stage or enter a Gregorian birth date. The date stays on this screen. For premature babies, ask your care team which stage to use.",
          "ዕድሜ ይምረጡ ወይም የልደት ቀን በፈረንጆች አቆጣጠር ያስገቡ። ቀኑ አይቀመጥም። ጊዜው ሳይደርስ ለተወለደ ህፃን ባለሙያ ያማክሩ።",
        )}
      >
        <label className="field">
          {t("Birth date (optional)", "የልደት ቀን (አማራጭ)")}
          <input
            type="date"
            value={date}
            onChange={(e) => choose(e.target.value)}
          />
        </label>
      </Intro>
      <div className="wrap stack">
        <div className="row">
          {ageBands.map((a) => (
            <button
              key={a.id}
              className="chip"
              aria-pressed={!invalid && a.id === band}
              onClick={() => {
                choose("");
                setBand(a.id);
              }}
            >
              {t(a.label, a.labelAm)}
            </button>
          ))}
        </div>
        <div key={band} className="stack reveal" aria-live="polite">
          {invalid ? (
            <p role="alert">
              {t(
                "Choose a date from birth to under five years.",
                "ከልደት እስከ አምስት ዓመት በታች የሆነ ቀን ይምረጡ።",
              )}
            </p>
          ) : !band ? (
            <p>
              {t(
                "Choose an age group to see guidance.",
                "መመሪያውን ለማየት የዕድሜ ክልል ይምረጡ።",
              )}
            </p>
          ) : !plans ? (
            <p>{t("Loading…", "በመጫን ላይ…")}</p>
          ) : !plan ? (
            <p className="notice">
              {t(
                "A reviewed plan isn’t available for this stage yet. Contact the care team for guidance.",
                "ለዚህ ዕድሜ የተረጋገጠ ዕቅድ ገና የለም። የጤና ቡድኑን ያማክሩ።",
              )}
            </p>
          ) : (
            <>
              <h2>{t(plan.title, plan.titleAm)}</h2>
              <p>{t(plan.summary, plan.summaryAm)}</p>
              <div className="grid gap-6 md:grid-cols-2">
                {sections.map(([heading, items], i) =>
                  items?.length && !(band === "under6m" && i >= 1 && i <= 3) ? (
                    <div
                      key={heading}
                      className="stack border-t border-marketing-line py-4"
                    >
                      <h3>{heading}</h3>
                      <ul className="list-disc space-y-2 pl-5">
                        {items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null,
                )}
              </div>
              <small>
                {t("Reviewed version", "የተረጋገጠ ስሪት")} {plan.version}
              </small>
            </>
          )}
        </div>
        <div className="row">
          <Booking />
          <Link className="more" href="/services#lactation-infant-feeding">
            {t("Breastfeeding support", "የጡት ማጥባት ድጋፍ")}
          </Link>
        </div>
      </div>
    </>
  );
}
