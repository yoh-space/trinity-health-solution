import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import {
  calculateEnergyEstimate,
  type ActivityLevel,
  type FormulaSex,
} from "../../../../packages/nutrition/src/index";
import { ServicePage, Action, styles } from "../components/ServicePage";
import { useTrinityStore } from "../store/useTrinityStore";
const activities = [
  ["sedentaryConfined", "Mostly in bed", "በአብዛኛው በአልጋ"],
  ["verySedentary", "Very little movement", "በጣም አነስተኛ"],
  ["sedentary", "Mostly seated", "በአብዛኛው ተቀምጦ"],
  ["light", "Light", "ቀላል"],
  ["lightModerate", "Light to moderate", "ከቀላል እስከ መካከለኛ"],
  ["moderate", "Moderate", "መካከለኛ"],
  ["heavy", "Heavy", "ከባድ"],
  ["veryHeavy", "Very heavy", "በጣም ከባድ"],
] as const;
export default function Calculator() {
  const am = useTrinityStore((s) => s.language) === "am";
  const [values, set] = useState({ age: "", heightCm: "", weightKg: "" });
  const [sex, select] = useState<FormulaSex>();
  const [activity, choose] = useState<ActivityLevel>();
  const [expanded, expand] = useState(false);
  const number = (s: string) =>
    /^\d+([.,]\d+)?$/.test(s.trim()) ? Number(s.replace(",", ".")) : NaN;
  const result =
    sex &&
    activity &&
    calculateEnergyEstimate({
      sex,
      activity,
      age: number(values.age),
      heightCm: number(values.heightCm),
      weightKg: number(values.weightKg),
    });
  return (
    <ServicePage title={am ? "የአዋቂዎች ሥነ ምግብ" : "Adult nutrition"}>
      <Text style={styles.body}>
        {am
          ? "ለጤናማ አዋቂዎች ግምት ብቻ። በእርግዝና፣ ጡት በማጥባት ወይም በሕመም ጊዜ ባለሙያ ያማክሩ።"
          : "General estimates for healthy adults. For pregnancy, breastfeeding or a medical condition, ask the care team."}
      </Text>
      {(
        [
          ["age", am ? "ዕድሜ" : "Age", "18–100"],
          ["heightCm", am ? "ቁመት (ሴሜ)" : "Height (cm)", "100–250"],
          ["weightKg", am ? "ክብደት (ኪግ)" : "Weight (kg)", "25–300"],
        ] as const
      ).map(([key, label, range]) => (
        <View key={key}>
          <Text style={styles.body}>
            {label} · {range}
          </Text>
          <TextInput
            style={styles.field}
            accessibilityLabel={label}
            keyboardType={key === "age" ? "number-pad" : "decimal-pad"}
            value={values[key]}
            onChangeText={(v) => set({ ...values, [key]: v })}
          />
        </View>
      ))}
      <Text style={styles.body}>{am ? "ፆታ" : "Sex for calculation"}</Text>
      <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
        {(["female", "male"] as const).map((s) => (
          <Action
            key={s}
            label={
              s === "female" ? (am ? "ሴት" : "Female") : am ? "ወንድ" : "Male"
            }
            onPress={() => select(s)}
            selected={sex === s}
          />
        ))}
      </View>
      <Action
        label={
          (am ? "የቀን እንቅስቃሴ" : "Daily activity") +
          " · " +
          (activities.find((a) => a[0] === activity)?.[am ? 2 : 1] ??
            (am ? "ይምረጡ" : "Choose"))
        }
        onPress={() => expand(!expanded)}
      />
      {expanded &&
        activities.map(([key, en, local]) => (
          <Action
            key={key}
            label={am ? local : en}
            selected={activity === key}
            onPress={() => {
              choose(key);
              expand(false);
            }}
          />
        ))}
      {result ? (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.button, styles.active]}
        >
          <Text style={styles.link}>BMI {result.bmi}</Text>
          <Text style={styles.body}>
            {result.tdee} {am ? "ካሎሪ በቀን" : "kcal / day"} ·{" "}
            {result.proteinGrams} {am ? "ግ ፕሮቲን በቀን" : "g protein / day"}
          </Text>
        </View>
      ) : (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {am
            ? "ሁሉንም መረጃ በተጠቀሰው ክልል ያስገቡ።"
            : "Complete all fields within the ranges shown."}
        </Text>
      )}
    </ServicePage>
  );
}
