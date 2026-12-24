import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { ImageBackground } from "react-native";
import { useRouter, type Href } from "expo-router";
import {
  useWindowDimensions,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { clientColors as c } from "../constants/clientColors";
import {
  services,
  serviceRoute,
  type Service,
} from "../constants/serviceRoutes";
import { useState } from "react";
import { welcomeCopy } from "../components/welcome/welcomeCopy";
import { useTrinityStore } from "../store/useTrinityStore";

export default function OnboardingScreen({
  finish,
  home = false,
}: {
  finish?: () => void;
  home?: boolean;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const compact = useWindowDimensions().height < 680;
  const language = useTrinityStore((s) => s.language);
  const am = language === "am";
  const setLanguage = useTrinityStore((s) => s.setLanguage);
  // First run separates welcome from goal choice (UX Phase 1); guest
  // Home (home=true) keeps the everyday service directory.
  const [step, setStep] = useState<"welcome" | "goal">("welcome");
  const [goal, setGoal] = useState<Service | null>(null);
  const copy = welcomeCopy[language];
  function go(path: string) {
    finish?.();
    if (home) router.push(path as Href);
    else router.replace(path as Href);
  }
  return (
    <SafeAreaView
      style={styles.page}
      edges={["top", "left", "right", "bottom"]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.bar}>
          <Text style={styles.brand}>Trinity Health</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setLanguage(am ? "en" : "am")}
            style={styles.language}
          >
            <Text style={styles.link}>{am ? "English" : "አማርኛ"}</Text>
          </Pressable>
        </View>
        {!home && step === "welcome" ? (
          <View>
            <ImageBackground
              source={require("../assets/images/health-worker-consultation.jpg")}
              resizeMode="cover"
              imageStyle={styles.welcomeImage}
              style={styles.welcomeHero}
              accessibilityLabel={
                am
                  ? "የጤና ባለሙያ ከቤተሰብ ጋር ሲመክር"
                  : "A health worker supporting a family"
              }
            >
              <View style={styles.heroShade} />
              <View style={styles.heroCopy}>
                <Text style={styles.eyebrow}>
                  {am ? "TRINITY HEALTH" : "TRINITY HEALTH"}
                </Text>
                <Text accessibilityRole="header" style={styles.welcomeTitle}>
                  {copy.headlineFirst} {copy.headlineSecond}
                </Text>
              </View>
            </ImageBackground>
            <Text style={styles.welcomeBody}>
              {am
                ? "ለእርስዎና ለቤተሰብዎ የሚስማማ የአመጋገብ እና የጤና መመሪያ።"
                : "Practical nutrition and health guidance, shaped around you and your family."}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setStep("goal")}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryLabel}>
                {am ? "ጀምር" : "Get started"}
              </Text>
              <Ionicons name="arrow-forward" size={20} color={c.surface} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={styles.skip}
              onPress={() => go(isSignedIn ? "/(app)/(tabs)" : "/public/home")}
            >
              <Text style={styles.link}>
                {am ? "ወደ መነሻ ይሂዱ" : "Explore as guest"}
              </Text>
            </Pressable>
            {!isSignedIn && (
              <Pressable
                accessibilityRole="button"
                style={styles.skip}
                onPress={() => go("/(auth)/sign-in")}
              >
                <Text style={styles.link}>{am ? "ይግቡ" : "Sign in"}</Text>
              </Pressable>
            )}
            <Text style={styles.privacyNote}>{copy.privacyNote}</Text>
          </View>
        ) : (
          <>
            {!home && (
              <Pressable
                accessibilityRole="button"
                style={styles.back}
                onPress={() => setStep("welcome")}
              >
                <Ionicons name="chevron-back" size={18} color={c.primary} />
                <Text style={styles.link}>{am ? "ተመለስ" : "Back"}</Text>
              </Pressable>
            )}
            <View style={styles.goalHeading}>
              <Text accessibilityRole="header" style={styles.title}>
                {am
                  ? "ዛሬ ምን ላይ ማተኮር ይፈልጋሉ?"
                  : "What would you like to focus on?"}
              </Text>
              <View
                style={styles.progressTrack}
                accessibilityLabel={am ? "ደረጃ 2 ከ 2" : "Step 2 of 2"}
              >
                <View style={styles.progressFill} />
              </View>
              <Text style={styles.goalHint}>
                {am
                  ? "ከዚህ ጀምሩ፤ ምርጫዎን በኋላ መቀየር ይችላሉ።"
                  : "Choose what matters today. You can change this later."}
              </Text>
            </View>
            {home && (
              <>
                <Text style={styles.homeEyebrow}>
                  {am ? "ዛሬ ለእርስዎ" : "A GOOD PLACE TO START"}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => go(serviceRoute("meals", !!isSignedIn))}
                  style={({ pressed }) => [
                    styles.featured,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={services.meals[2]}
                    color={c.primary}
                    size={28}
                  />
                  <Text style={styles.featuredLabel}>
                    {services.meals[am ? 1 : 0]}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={c.muted} />
                </Pressable>
                <View style={styles.shortcuts}>
                  {(["infant", "care", "learn"] as Service[]).map((key) => (
                    <Pressable
                      accessibilityRole="button"
                      key={key}
                      onPress={() => go(serviceRoute(key, !!isSignedIn))}
                      style={({ pressed }) => [
                        styles.shortcut,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={services[key][2]}
                        color={c.primary}
                        size={22}
                      />
                      <Text style={styles.shortcutLabel}>
                        {services[key][am ? 1 : 0]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.homeSection}></Text>
              </>
            )}
            {!home && (
              <>
                <View style={styles.goalGrid}>
                  {(
                    ["meals", "calculator", "infant", "maternal"] as Service[]
                  ).map((key) => {
                    const item = services[key];
                    const selected = goal === key;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={key}
                        onPress={() => setGoal(key)}
                        style={({ pressed }) => [
                          styles.goalCard,
                          selected && styles.goalSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.goalIcon,
                            selected && styles.goalIconSelected,
                          ]}
                        >
                          <Ionicons
                            name={item[2]}
                            color={selected ? c.surface : c.primary}
                            size={24}
                          />
                        </View>
                        <Text style={styles.goalLabel}>{item[am ? 1 : 0]}</Text>
                        <Ionicons
                          name={
                            selected
                              ? "checkmark-circle"
                              : "arrow-forward-circle-outline"
                          }
                          color={selected ? c.primary : c.subtle}
                          size={21}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.secondaryGoals}>
                  <Text style={styles.secondaryHeading}>
                    {am ? "ወይም ይመልከቱ" : "Or explore"}
                  </Text>
                  {(["care", "opal", "learn"] as Service[]).map((key) => (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      onPress={() => go(serviceRoute(key, !!isSignedIn))}
                      style={({ pressed }) => [
                        styles.secondaryRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={services[key][2]}
                        size={19}
                        color={c.primary}
                      />
                      <Text style={styles.secondaryLabel}>
                        {services[key][am ? 1 : 0]}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={c.muted}
                      />
                    </Pressable>
                  ))}
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={!goal}
                  onPress={() => goal && go(serviceRoute(goal, !!isSignedIn))}
                  style={({ pressed }) => [
                    styles.primary,
                    styles.continueButton,
                    !goal && styles.disabled,
                    pressed && goal && styles.pressed,
                  ]}
                >
                  <Text style={styles.primaryLabel}>
                    {am ? "ቀጥል" : "Continue"}
                  </Text>
                  <Ionicons name="arrow-forward" size={20} color={c.surface} />
                </Pressable>
              </>
            )}
            {!home && (
              <Pressable
                accessibilityRole="button"
                style={styles.skip}
                onPress={() =>
                  go(isSignedIn ? "/(app)/(tabs)" : "/public/home")
                }
              >
                <Text style={styles.link}>
                  {am ? "ወደ መነሻ ይሂዱ" : "Go to home"}
                </Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.canvas },
  content: {
    width: "100%",
    maxWidth: 580,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 90,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  brand: { color: c.primary, fontSize: 18, fontWeight: "700" },
  language: { minHeight: 48, justifyContent: "center", paddingHorizontal: 12 },
  title: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.65,
    color: c.ink,
    marginTop: 22,
    marginBottom: 24,
  },
  list: {
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  row: {
    flexDirection: "row",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    alignItems: "center",
    minHeight: 62,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.line,
  },
  label: {
    color: c.ink,
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    lineHeight: 23,
  },
  pressed: { backgroundColor: c.sage },
  link: { fontWeight: "600", fontSize: 16, color: c.primary },
  skip: { alignItems: "center", padding: 16, marginTop: 10, minHeight: 48 },
  welcomeHero: {
    minHeight: 300,
    borderRadius: 26,
    overflow: "hidden",
    justifyContent: "flex-end",
    marginTop: 22,
    backgroundColor: c.heading,
  },
  welcomeImage: { borderRadius: 26 },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5, 26, 15, 0.44)",
  },
  heroCopy: { padding: 22 },
  goalHeading: { marginBottom: 14 },
  goalHint: { color: c.muted, fontSize: 15, lineHeight: 22, marginTop: 8 },
  progressTrack: {
    height: 4,
    backgroundColor: c.line,
    borderRadius: 4,
    marginTop: 10,
    overflow: "hidden",
  },
  progressFill: {
    width: "100%",
    height: "100%",
    backgroundColor: c.primary,
    borderRadius: 4,
  },
  goalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  goalCard: {
    width: "48%",
    minHeight: 136,
    backgroundColor: c.surface,
    borderColor: c.line,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    justifyContent: "space-between",
    gap: 8,
  },
  goalSelected: {
    backgroundColor: c.sage,
    borderColor: c.primary,
    borderWidth: 2,
  },
  goalIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: c.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  goalIconSelected: { backgroundColor: c.primary },
  goalLabel: {
    flex: 1,
    color: c.ink,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "700",
  },
  secondaryGoals: { marginTop: 18 },
  secondaryHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: c.muted,
    marginBottom: 4,
  },
  secondaryRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.line,
    paddingHorizontal: 8,
  },
  secondaryLabel: { flex: 1, color: c.ink, fontSize: 15, fontWeight: "600" },
  continueButton: { marginTop: 18, marginBottom: 14 },
  disabled: { opacity: 0.48 },
  homeEyebrow: {
    color: c.primary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 8,
    marginBottom: 12,
  },
  homeSection: {
    color: c.ink,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 28,
    marginBottom: 12,
  },
  eyebrow: {
    color: c.primary,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 28,
  },
  welcomeTitle: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: c.surface,
    marginTop: 12,
  },
  welcomeBody: {
    fontSize: 17,
    lineHeight: 26,
    color: c.muted,
    marginTop: 18,
    marginBottom: 20,
  },
  primary: {
    backgroundColor: c.primary,
    borderRadius: 16,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
  },
  primaryLabel: { color: c.surface, fontSize: 17, fontWeight: "700" },
  privacyNote: {
    textAlign: "center",
    color: c.muted,
    fontSize: 14,
    marginTop: 8,
  },
  featured: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: c.sage,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 20,
    minHeight: 72,
    marginBottom: 12,
  },
  featuredLabel: {
    color: c.ink,
    fontSize: 19,
    fontWeight: "700",
    flex: 1,
    lineHeight: 26,
  },
  shortcuts: { flexDirection: "row", gap: 12, marginBottom: 12 },
  shortcut: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 16,
    minHeight: 88,
    justifyContent: "center",
  },
  shortcutLabel: {
    color: c.ink,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 19,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 48,
    marginTop: 8,
  },
});
