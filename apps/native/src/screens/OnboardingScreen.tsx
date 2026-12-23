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
  const am = useTrinityStore((s) => s.language) === "am";
  const setLanguage = useTrinityStore((s) => s.setLanguage);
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
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            compact && { marginTop: 4, marginBottom: 12, fontSize: 26 },
          ]}
        >
          {am ? "በምን እንርዳዎ?" : "How can we help?"}
        </Text>
        {!isLoaded ? (
          <ActivityIndicator color={c.primary} />
        ) : (
          <>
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
  skip: { alignItems: "center", padding: 16, marginTop: 10 },
});
