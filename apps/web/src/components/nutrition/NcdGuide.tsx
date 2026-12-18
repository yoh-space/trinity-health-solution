"use client";
import { useContext } from "react";
import Link from "next/link";
import { Booking, Intro } from "../marketing/Guide";
import { NutritionContext } from "./NutritionFrame";
import { useNutritionLabels } from "./Cookbook";
export function NcdGuide() {
  const { goals, t } = useNutritionLabels();
  const { setGoal } = useContext(NutritionContext);
  const rows = [
    [
      t("Diabetes", "የስኳር በሽታ"),
      t(
        "Compare carbohydrates, fiber and added sugar per serving. Ask your clinician about timing and medication.",
        "በአንድ መጠን ያለውን ካርቦሃይድሬት፣ ፋይበርና ተጨማሪ ስኳር ያወዳድሩ። ስለ ምግብ ሰዓትና መድኃኒት ሐኪምዎን ያማክሩ።",
      ),
    ],
    [
      t("High blood pressure", "ከፍተኛ የደም ግፊት"),
      t(
        "Compare sodium in similar portions, including salt and seasonings. Confirm your daily target with your care team.",
        "ጨውና ቅመሞችን ጨምሮ እኩል መጠን ባለው ምግብ ውስጥ ያለውን ሶዲየም ያወዳድሩ። የቀን ግብዎን ከሐኪምዎ ጋር ያረጋግጡ።",
      ),
    ],
    [
      t("Heart health and cholesterol", "የልብ ጤናና ኮሌስትሮል"),
      t(
        "Compare fiber and sodium. The total fat column does not distinguish saturated fat.",
        "ፋይበርና ሶዲየም ያወዳድሩ። ጠቅላላ ስብ የስብ ዓይነትን አይለይም።",
      ),
    ],
    [
      t("Weight management", "የክብደት ቁጥጥር"),
      t(
        "Review portions and energy with a professional before setting a goal.",
        "ግብ ከማውጣትዎ በፊት የምግብ መጠንና ኃይልን ከባለሙያ ጋር ይገምግሙ።",
      ),
    ],
    [
      t("Kidney disease or multiple conditions", "የኩላሊት በሽታ ወይም ተደራራቢ ሕመም"),
      t(
        "Protein, fluids and electrolytes need individual assessment. Request a consultation before planning.",
        "ፕሮቲን፣ ፈሳሽና ማዕድናት የግል ግምገማ ይፈልጋሉ። ከማቀድዎ በፊት ባለሙያ ያማክሩ።",
      ),
    ],
  ];
  return (
    <>
      <Intro
        title={t("Nutrition and chronic conditions", "አመጋገብና ሥር የሰደዱ በሽታዎች")}
        copy={t(
          "Use the food table to prepare questions for your care team. Trinity does not generate treatment diets or individual disease targets.",
          "ለጤና ባለሙያዎ ጥያቄ ለማዘጋጀት የምግብ ሰንጠረዡን ይጠቀሙ። የግል የሕክምና አመጋገብ ዕቅድ አይሰጥም።",
        )}
        image="pregnancy-plate.jpg"
      >
        <Booking />
        <Link className="more" href="/nutrition/food-composition">
          {t("Compare foods", "ምግቦችን ያወዳድሩ")}
        </Link>
      </Intro>
      <div className="wrap grid gap-10 md:grid-cols-2 items-start">
        <div>
          {rows.map(([title, text], i) => (
            <details className="fold" key={i} open={i === 0}>
              <summary>{title}</summary>
              <div>{text}</div>
            </details>
          ))}
        </div>
        <div className="panel stack">
          <h2>{t("Choose a general goal", "አጠቃላይ ግብ ይምረጡ")}</h2>
          <p>
            {t(
              "Open the planner with a preference. It won’t check clinical limits or save a diagnosis.",
              "የሚመርጡትን ግብ ይዘው ያቅዱ። የሕክምና ገደብ አይፈትሽም፣ የሕመም መረጃም አያስቀምጥም።",
            )}
          </p>
          {Object.entries(goals).map(([id, label]) => (
            <Link
              className="chip"
              key={id}
              href="/nutrition/meal-plans"
              onClick={() => setGoal(id)}
            >
              {label} →
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
