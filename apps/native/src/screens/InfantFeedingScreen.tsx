import { getInfantAgeBand } from "../../../../packages/nutrition/src/index";
import { useState } from "react";
import { Button } from "react-native";
import { useQuery, useConvexAuth } from "convex/react";
import { anyApi } from "convex/server";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTrinityStore } from "../store/useTrinityStore";

const ageBands = [
  { id: "under6m", en: "Birth to under 6 months", am: "ከተወለደ እስከ 6 ወር በታች" },
  { id: "6to8m", en: "6–8 months", am: "6–8 ወር" },
  { id: "9to11m", en: "9–11 months", am: "9–11 ወር" },
  { id: "12to23m", en: "12–23 months", am: "12–23 ወር" },
  { id: "2to5y", en: "24–59 months", am: "24–59 ወራት" },
] as const;

type InfantPlan = {
  ageBand: (typeof ageBands)[number]["id"];
  summary: string;
  summaryAm: string;
  feedingFrequency: string[];
  feedingFrequencyAm: string[];
  textureGuidance: string[];
  textureGuidanceAm: string[];
  exampleFoods: string[];
  exampleFoodsAm: string[];
  safetyWarnings: string[];
  safetyWarningsAm: string[];
  referralTriggers: string[];
  referralTriggersAm: string[];
  version: string;
};

export default function InfantFeedingScreen() {
  const language = useTrinityStore((state) => state.language);
  const am = language === "am";
  const router = useRouter();
  const { person:requestedPerson } = useLocalSearchParams<{ person?: string }>();
  const { isAuthenticated } = useConvexAuth();
  const person=isAuthenticated?requestedPerson:undefined;
  const family = useQuery(
    anyApi.dashboard.listProfiles,
    person && isAuthenticated ? {} : "skip",
  ) as { id: string; relationship: string }[] | undefined;
  const target = family?.find(
    (p) => p.id === person && p.relationship === "child",
  );
  const saved = useQuery(
    anyApi.dashboard.serviceInputs,
    target ? { profileId: target.id } : "skip",
  );
  let stage: ReturnType<typeof getInfantAgeBand> | undefined;
  if (saved?.birthDate) {
    try {
      stage = getInfantAgeBand(saved.birthDate);
    } catch {
      stage = undefined;
    }
  }
  const [choice, choose] = useState<typeof stage>();
  const needsReview =
    (!!person && (!target || !saved?.birthDate)) ||
    saved?.nutrition?.feeding === "review" ||
    (!!saved?.birthDate && !stage);
  const loadingProfile =
    !!person &&
    isAuthenticated &&
    (!family || (!!target && saved === undefined));
  const plans = useQuery(anyApi.nutrition.listApprovedInfantPlans) as
    | InfantPlan[]
    | undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>
          {am ? "የህፃናት አመጋገብ" : "INFANT AND CHILD FEEDING"}
        </Text>
        <Text style={styles.title}>
          {am ? "በዕድሜ የተመሰረተ መመሪያ" : "Guidance for every growing stage"}
        </Text>
        <Text style={styles.subtitle}>
          {am
            ? "የተፈቀዱ መመሪያዎችን በልጅዎ ዕድሜ ይመልከቱ።"
            : "Browse reviewed feeding guidance by age. This is education, not a diagnosis or personal treatment plan."}
        </Text>
        {needsReview && !loadingProfile ? (
          <Button
            title={
              am
                ? "የጤና ባለሙያ ያነጋግሩ"
                : "Contact Trinity for individual feeding guidance"
            }
            onPress={() =>
              router.push({
                pathname: "/(app)/(tabs)/care",
                params: { person },
              })
            }
          />
        ) : loadingProfile || plans === undefined ? (
          <Text style={styles.empty}>
            {am ? "በመጫን ላይ…" : "Loading reviewed guidance…"}
          </Text>
        ) : null}
        {!person && (
          <View style={styles.ageGrid}>
            {ageBands.map((b) => {
              const selected = choice === b.id;
              return (
                <Pressable
                  key={b.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => choose(b.id)}
                  style={({ pressed }) => [
                    styles.ageTile,
                    selected && styles.ageTileSelected,
                    pressed && styles.ageTilePressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.ageTileLabel,
                      selected && styles.ageTileLabelSelected,
                    ]}
                  >
                    {am ? b.am : b.en}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {ageBands
          .filter(
            (b) =>
              !needsReview &&
              !loadingProfile &&
              (person ? stage : choice) === b.id,
          )
          .map((band) => {
            const plan = plans?.find((item) => item.ageBand === band.id);
            return (
              <View key={band.id} style={styles.card}>
                <Text style={styles.bandAm}>{band.am}</Text>
                <Text style={styles.band}>{band.en}</Text>
                {plan ? (
                  <>
                    <Text style={styles.body}>
                      {am ? plan.summaryAm : plan.summary}
                    </Text>
                    <Text style={styles.label}>
                      {am ? "የመመገቢያ ልምድ" : "Feeding rhythm"}
                    </Text>
                    <Text style={styles.body}>
                      {(am
                        ? plan.feedingFrequencyAm
                        : plan.feedingFrequency
                      ).join(" ")}
                    </Text>
                    <Text style={styles.label}>
                      {am ? "የምግብ አቀራረብ" : "Texture"}
                    </Text>
                    <Text style={styles.body}>
                      {(am
                        ? plan.textureGuidanceAm
                        : plan.textureGuidance
                      ).join(" ")}
                    </Text>
                    <Text style={styles.label}>
                      {am ? "ምሳሌዎች" : "Examples"}
                    </Text>
                    <Text style={styles.body}>
                      {(am ? plan.exampleFoodsAm : plan.exampleFoods).join(
                        ", ",
                      )}
                    </Text>
                    <View style={styles.safetyBox}>
                      <Text style={styles.safetyLabel}>
                        {am ? "የደህንነት ማስታወሻ" : "Safety"}
                      </Text>
                      <Text style={styles.safetyText}>
                        {(am
                          ? plan.safetyWarningsAm
                          : plan.safetyWarnings
                        ).join(" ")}
                      </Text>
                    </View>
                    {(am
                      ? plan.referralTriggersAm
                      : plan.referralTriggers
                    ).length > 0 && (
                      <View style={styles.referralBox}>
                        <Text style={styles.referralLabel}>
                          {am ? "የጤና ባለሙያ ያነጋግሩ" : "When to seek care"}
                        </Text>
                        {(am
                          ? plan.referralTriggersAm
                          : plan.referralTriggers
                        ).map((trigger) => (
                          <Text key={trigger} style={styles.referralText}>
                            • {trigger}
                          </Text>
                        ))}
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            router.push({
                              pathname: "/(app)/(tabs)/care",
                              params: person ? { person } : {},
                            })
                          }
                          style={({ pressed }) => [
                            styles.referralAction,
                            pressed && styles.ageTilePressed,
                          ]}
                        >
                          <Text style={styles.referralActionLabel}>
                            {am
                              ? "የጤና ባለሙያ ያነጋግሩ"
                              : "Contact Trinity for individual feeding guidance"}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                    <Text style={styles.version}>
                      {am
                        ? `የመመሪያ ስሪት ${plan.version}`
                        : `Guidance version ${plan.version}`}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.empty}>
                    {am
                      ? "ይህ የዕድሜ ምድብ ለጤና ባለሙያ ግምገማ እየተዘጋጀ ነው።"
                      : "This age category is being prepared for clinical review."}
                  </Text>
                )}
              </View>
            );
          })}
        <Text style={styles.footerNote}>
          {am
            ? "የመመገብ ወይም የእድገት ስጋት ካለ የጤና ባለሙያን ያነጋግሩ።"
            : "Contact a qualified health professional for feeding or growth concerns."}
        </Text>
        <Text onPress={() => router.canGoBack()?router.back():router.replace(isAuthenticated?"/(app)/(tabs)":"/public/home")} style={styles.back}>
          {am ? "ተመለስ" : "Back"}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: "#F7FAF7", flex: 1 },
  content: { padding: 18, paddingBottom: 40 },
  eyebrow: {
    color: "#438451",
    fontFamily: "Righteous_400Regular",
    fontSize: 13,
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: "#1D3023",
    fontFamily: "Righteous_400Regular",
    fontSize: 28,
    lineHeight: 33,
  },
  subtitle: {
    color: "#6D7B70",
    fontFamily: "Righteous_400Regular",
    fontSize: 15,
    lineHeight: 21,
    marginTop: 9,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DCE7DD",
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
  },
  bandAm: {
    color: "#438451",
    fontFamily: "Righteous_400Regular",
    fontSize: 13,
  },
  band: {
    color: "#1D3023",
    fontFamily: "Righteous_400Regular",
    fontSize: 20,
    marginTop: 4,
  },
  label: {
    color: "#315F3C",
    fontFamily: "Righteous_400Regular",
    fontSize: 14,
    marginTop: 13,
  },
  body: {
    color: "#526357",
    fontFamily: "Righteous_400Regular",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  safetyBox: {
    backgroundColor: "#FFF8E7",
    borderRadius: 12,
    marginTop: 14,
    padding: 12,
  },
  safetyLabel: {
    color: "#6B4B14",
    fontFamily: "Righteous_400Regular",
    fontSize: 14,
  },
  safetyText: {
    color: "#6B5C3C",
    fontFamily: "Righteous_400Regular",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  ageGrid: { gap: 10, marginTop: 16 },
  ageTile: {
    minHeight: 56,
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#DCE7DD",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  ageTileSelected: { backgroundColor: "#E8F5EC", borderColor: "#16803F" },
  ageTilePressed: { opacity: 0.85 },
  ageTileLabel: { color: "#1D3023", fontSize: 16, fontWeight: "600" },
  ageTileLabelSelected: { color: "#14532D" },
  referralBox: {
    backgroundColor: "#FDECEA",
    borderColor: "#F2C6C2",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  referralLabel: { color: "#7A271F", fontSize: 15, fontWeight: "700" },
  referralText: {
    color: "#6B3A35",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  referralAction: {
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#B3261E",
    borderRadius: 12,
    marginTop: 12,
    paddingHorizontal: 16,
  },
  referralActionLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  version: {
    color: "#829187",
    fontFamily: "Righteous_400Regular",
    fontSize: 11,
    marginTop: 12,
  },
  empty: {
    color: "#7B897E",
    fontFamily: "Righteous_400Regular",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  footerNote: {
    color: "#6D7B70",
    fontFamily: "Righteous_400Regular",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 20,
  },
  back: {
    color: "#16803F",
    fontFamily: "Righteous_400Regular",
    fontSize: 15,
    marginTop: 18,
  },
});
