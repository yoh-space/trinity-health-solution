import { useAuth } from "@clerk/expo";
import { useRouter, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { clientColors as c } from "../constants/clientColors";
import { useTrinityStore } from "../store/useTrinityStore";
export function ServicePage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const am = useTrinityStore((s) => s.language) === "am";
  const router = useRouter();
  const { isSignedIn } = useAuth();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Pressable
          accessibilityRole="button"
          style={{ minHeight: 48, justifyContent: "center" }}
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace(
                  (isSignedIn ? "/(app)/(tabs)" : "/public/home") as Href,
                )
          }
        >
          <Text style={styles.link}>{am ? "‹ ተመለስ" : "‹ Back"}</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Action({
  label,
  onPress,
  selected,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (pressed || selected) && styles.active,
      ]}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}
export const styles = StyleSheet.create({
  content: {
    width: "100%",
    alignSelf: "center",
    maxWidth: 560,
    padding: 20,
    gap: 14,
    paddingBottom: 110,
  },
  title: { color: c.ink, fontSize: 28, fontWeight: "700", marginBottom: 6 },
  link: { color: c.primary, fontSize: 16, fontWeight: "600" },
  body: { color: c.body, fontSize: 16, lineHeight: 24 },
  button: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    borderColor: c.line,
    backgroundColor: c.surface,
    padding: 14,
    justifyContent: "center",
  },
  active: { backgroundColor: c.sage, borderColor: c.primary },
  field: {
    color: c.ink,
    fontSize: 17,
    borderRadius: 12,
    backgroundColor: c.surface,
    borderColor: c.line,
    borderWidth: 1,
    minHeight: 50,
    padding: 12,
  },
});
