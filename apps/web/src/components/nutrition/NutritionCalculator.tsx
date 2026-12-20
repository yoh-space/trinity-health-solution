"use client";
import { useInputs } from "./ProfileService";
import Link from "next/link";
import { useContext, useState } from "react";
import {
  calculateEnergyEstimate,
  type EnergyEstimate,
  type ActivityLevel,
} from "@/lib/nutrition/energyEstimate";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { NutritionContext } from "./NutritionFrame";
import { Booking } from "../marketing/Guide";

export function NutritionCalculator({
  compact = false,
}: {
  compact?: boolean;
}) {
  const saved = useInputs();
  const { t } = useMarketingLanguage();
  const { setEstimate } = useContext(NutritionContext);
  const [result, setResult] = useState<EnergyEstimate | null>(null);
  const requiresReview =
    saved.nutrition?.health === "care" ||
    saved.nutrition?.health === "diabetes";
  const [blocked, setBlocked] = useState(requiresReview);
  const [imperial, setImperial] = useState(false);
  const [error, setError] = useState(false);
  function reset() {
    setResult(null);
    setEstimate(null);
    setError(false);
  }
  const levels = {
    sedentaryConfined: t("Confined to bed", "አልጋ ላይ"),
    verySedentary: t("Very little movement", "በጣም ዝቅተኛ"),
    sedentary: t("Mostly seated", "በአብዛኛው ቁጭ ብሎ"),
    light: t("Light", "ቀላል"),
    lightModerate: t("Light to moderate", "ከቀላል እስከ መካከለኛ"),
    moderate: t("Moderate", "መካከለኛ"),
    heavy: t("Heavy", "ከባድ"),
    veryHeavy: t("Very heavy", "በጣም ከባድ"),
  };
  const categories = {
    underweight: t("Underweight", "ዝቅተኛ ክብደት"),
    healthy: t("Healthy range", "መደበኛ ክብደት"),
    overweight: t("Overweight", "ከመጠን በላይ"),
    obesity: t("Obesity range", "ውፍረት"),
  };
  const title = t("Adult nutrition calculator", "የአዋቂዎች አመጋገብ ማስያ");
  return (
    <div className={compact ? "stack" : "wrap stack"}>
      {!compact && <h1>{title}</h1>}
      <p className="hint">
        {t(
          "For adults aged 18–100. These screening estimates stay in this session and aren’t a prescription.",
          "ከ18–100 ዓመት ለሆኑ አዋቂዎች። ግምቱ እዚህ ብቻ ይቆያል። የሕክምና ትእዛዝ አይደለም።",
        )}
      </p>
      <div
        className={compact ? "stack" : "grid gap-8 lg:grid-cols-2 items-start"}
      >
        <form
          className={compact ? "stack" : "panel stack"}
          onChange={reset}
          onSubmit={(e) => {
            e.preventDefault();
            if (blocked) return;
            const fields = new FormData(e.currentTarget);
            const estimate = calculateEnergyEstimate({
              age: Number(fields.get("age")),
              heightCm: Number(fields.get("height")) * (imperial ? 2.54 : 1),
              weightKg:
                Number(fields.get("weight")) * (imperial ? 0.45359237 : 1),
              activity: fields.get("activity") as ActivityLevel,
              sex: fields.get("sex") === "male" ? "male" : "female",
            });
            if (!estimate || estimate.tdee <= 0) {
              setError(true);
              return;
            }
            setResult(estimate);
            setEstimate({scope:saved.scope??"manual",value:estimate});
          }}
        >
          <label className="flex items-start gap-3 text-sm">
            <input
              className="mt-1 size-4 shrink-0"
              type="checkbox"
              disabled={requiresReview}
              checked={blocked}
              onChange={(e) => setBlocked(e.target.checked)}
            />
            {t(
              "I’m pregnant, breastfeeding or need a medical diet, including for diabetes or kidney disease.",
              "ነፍሰ ጡር ነኝ፣ ጡት አጠባለሁ ወይም ለስኳር፣ ለኩላሊት ወይም ለሌላ ሕመም ልዩ አመጋገብ ያስፈልገኛል።",
            )}
          </label>
          {blocked ? (
            <div className="notice stack">
              <p>
                {t(
                  "Your needs require individual assessment.",
                  "የግል ግምገማ ያስፈልግዎታል።",
                )}
              </p>
              <Booking />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="field">
                  {t("Age", "ዕድሜ")}
                  <input
                    type="number"
                    name="age"
                    defaultValue={saved.age}
                    required
                    min="18"
                    max="100"
                  />
                </label>
                <label className="field">
                  {t("Formula sex", "ጾታ")}
                  <select
                    required
                    name="sex"
                    defaultValue={saved.formulaSex ?? ""}
                  >
                    <option value="">—</option>
                    <option value="female">{t("Female", "ሴት")}</option>
                    <option value="male">{t("Male", "ወንድ")}</option>
                  </select>
                </label>
                <label className="field">
                  {t("Height", "ቁመት")} ({imperial ? "in" : "cm"})
                  <input
                    key={String(imperial)}
                    type="number"
                    name="height"
                    defaultValue={imperial ? undefined : saved.heightCm}
                    required
                    min="1"
                    step="any"
                  />
                </label>
                <label className="field">
                  {t("Weight", "ክብደት")} ({imperial ? "lb" : "kg"})
                  <input
                    key={String(imperial)}
                    type="number"
                    name="weight"
                    defaultValue={imperial ? undefined : saved.weightKg}
                    required
                    min="1"
                    step="any"
                  />
                </label>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={imperial}
                  onChange={(e) => setImperial(e.target.checked)}
                />{" "}
                {t("Use inches and pounds", "ኢንችና ፓውንድ ይጠቀሙ")}
              </label>
              <label className="field">
                {t("Activity level", "የእንቅስቃሴ ደረጃ")}
                <select
                  name="activity"
                  required
                  defaultValue={
                    saved.activity && Object.hasOwn(levels, saved.activity)
                      ? saved.activity
                      : ""
                  }
                >
                  <option value="">—</option>
                  {Object.entries(levels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="action">
                {t("Calculate my needs", "ፍላጎቴን አስላ")}
              </button>
            </>
          )}
          {error && (
            <p role="alert">
              {t(
                "Check your measurements. Supported range is 100–250 cm and 25–300 kg.",
                "ቁመት 100–250 ሴሜ፣ ክብደት 25–300 ኪግ ያስገቡ።",
              )}
            </p>
          )}
        </form>
        {!blocked && (
          <aside className="notice stack" aria-live="polite">
            <h3>{t("Your estimates", "የእርስዎ ግምት")}</h3>
            {[
              ["BMI", result?.bmi, "kg/m²"],
              [t("Energy", "ኃይል"), result?.tdee, t("kcal/day", "ኪ.ካሎሪ/ቀን")],
              [t("Protein", "ፕሮቲን"), result?.proteinGrams, t("g/day", "ግ/ቀን")],
            ].map(([k, v, u]) => (
              <div
                className="row justify-between border-b border-marketing-line pb-3"
                key={k}
              >
                <span>{k}</span>
                <span>
                  <strong key={v} className="reveal text-2xl tabular-nums">
                    {v ?? "—"}
                  </strong>{" "}
                  {u}
                </span>
              </div>
            ))}
            {result && <p>BMI · {categories[result.bmiCategory]}</p>}
            <details className="fold">
              <summary>{t("Calculation method", "የስሌት ዘዴ")}</summary>
              <div>
                BMI = kg / m² · Mifflin–St Jeor ×{" "}
                {t("activity factor", "የእንቅስቃሴ መጠን")} · {t("Protein", "ፕሮቲን")}{" "}
                0.8 g/kg
              </div>
            </details>
            <Link className="more" href="/nutrition/meal-plans">
              {t("Plan meals", "ምግብ ያቅዱ")} →
            </Link>
          </aside>
        )}
      </div>
    </div>
  );
}
