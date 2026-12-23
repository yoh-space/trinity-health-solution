import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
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
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
            <Text accessibilityRole="header" style={styles.welcomeTitle}>
              {copy.headlineFirst} {copy.headlineSecond}
            </Text>
            <Text style={styles.welcomeBody}>{copy.introduction}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setStep("goal")}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryLabel}>{copy.begin}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={styles.skip}
              onPress={() =>
                go(isSignedIn ? "/(app)/(tabs)" : "/public/home")
              }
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
            <Text
              accessibilityRole="header"
              style={[
                styles.title,
                compact && { marginTop: 4, marginBottom: 12, fontSize: 26 },
              ]}
            >
              {am ? "በምን እንርዳዎ?" : "How can we help?"}
            </Text>
          </>
        )}
        {!home && step === "welcome" ? null : !isLoaded ? (
          <ActivityIndicator color={c.primary} />
        ) : (
          <>
            {home && (
              <>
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
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={c.muted}
                  />
                </Pressable>
                <View style={styles.shortcuts}>
                  {(["opal", "learn", "calculator"] as Service[]).map(
                    (key) => (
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
                    ),
                  )}
                </View>
                <Text style={styles.privacyNote}>{copy.privacyNote}</Text>
              </>
            )}
            <View style={styles.list}>
              {(Object.keys(services) as Service[])
                .filter((key) => !home || key !== "opal")
                .map((key) => {
                  const item = services[key];
                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={key}
                      onPress={() => go(serviceRoute(key, !!isSignedIn))}
                      style={({ pressed }) => [
                        styles.row,
                        compact && { minHeight: 50, paddingVertical: 10 },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons name={item[2]} color={c.primary} size={22} />
                      <Text style={styles.label}>{item[am ? 1 : 0]}</Text>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={c.muted}
                      />
                    </Pressable>
                  );
                })}
            </View>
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
    color: c.ink,
    marginTop: 12,
  },
  welcomeBody: {
    fontSize: 17,
    lineHeight: 26,
    color: c.muted,
    marginTop: 16,
    marginBottom: 28,
  },
  primary: {
    backgroundColor: c.primary,
    borderRadius: 16,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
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
