import { clientColors } from "../../constants/clientColors";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  checkForAppUpdate,
  getCurrentAppVersion,
  getShortReleaseNotes,
  getUpdateActionUrl,
  type AppUpdateManifest,
} from "../../lib/appUpdate";

export function AppUpdatePrompt() {
  const [update, setUpdate] = useState<AppUpdateManifest | null>(null);
  const [failed, fail] = useState(false);
  const [opening, setOpening] = useState(false);
  const isMounted = useRef(true);
  const isChecking = useRef(false);

  const check = useCallback(async () => {
    if (isChecking.current) return;
    isChecking.current = true;
    const result = await checkForAppUpdate();
    if (isMounted.current) {
      fail(false);
      setUpdate(result);
    }
    isChecking.current = false;
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      isMounted.current = false;
      subscription.remove();
    };
  }, [check]);

  const openUpdate = async () => {
    if (!update || opening) return;
    setOpening(true);
    fail(false);
    try {
      for (const url of new Set([
        getUpdateActionUrl(update),
        update.releaseUrl,
      ])) {
        try {
          await Linking.openURL(url);
          setUpdate(null);
          return;
        } catch {
          continue;
        }
      }
      fail(true);
    } finally {
      setOpening(false);
    }
  };

  const releaseNotes = getShortReleaseNotes(update?.releaseNotes);

  return (
    <Modal
      visible={Boolean(update)}
      transparent
      animationType="fade"
      onRequestClose={() => setUpdate(null)}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.card}>
            <ScrollView>
              <View style={styles.iconCircle}>
                <Ionicons
                  name="cloud-download-outline"
                  size={28}
                  color={clientColors.primary}
                />
              </View>
              <Text style={styles.eyebrow}>TRINITY HEALTH SOLUTION</Text>
              <Text style={styles.title}>A new version is ready</Text>
              <Text style={styles.subtitle}>
                Update from version {getCurrentAppVersion()} to version{" "}
                {update?.version ?? ""} for the latest improvements and fixes.
              </Text>

              {releaseNotes ? (
                <View style={styles.notesCard}>
                  <Text style={styles.notesTitle}>What’s new</Text>
                  <Text style={styles.notes}>{releaseNotes}</Text>
                </View>
              ) : null}

              {failed && (
                <Text
                  accessibilityRole="alert"
                  selectable
                  style={styles.subtitle}
                >
                  Couldn’t open the download. Retry or copy this address into
                  your browser. {update?.releaseUrl}
                </Text>
              )}
              <Text style={styles.installHint}>
                {
                  "Android downloads the APK in your browser. iPhone users will be taken to the release page."
                }
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.updateButton,
                  pressed && styles.pressed,
                ]}
                onPress={openUpdate}
                accessibilityRole="button"
                accessibilityLabel="Download the latest Trinity Health Solution update"
              >
                {opening ? (
                  <ActivityIndicator color={clientColors.surface} />
                ) : (
                  <Ionicons
                    name="download-outline"
                    size={19}
                    color={clientColors.surface}
                  />
                )}
                <Text style={styles.updateButtonText}>Update now</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.laterButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => setUpdate(null)}
                accessibilityRole="button"
                accessibilityLabel="Dismiss update"
              >
                <Text style={styles.laterButtonText}>Maybe later</Text>
              </Pressable>
            </ScrollView>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: clientColors.overlay,
    flex: 1,
    justifyContent: "center",
    padding: 22,
  },
  safeArea: { flex: 1, justifyContent: "center", width: "100%" },
  card: {
    backgroundColor: clientColors.surface,
    borderRadius: 24,
    elevation: 18,
    maxHeight: "90%",
    padding: 24,
    shadowColor: clientColors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
  },
  iconCircle: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: clientColors.sage,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    marginBottom: 14,
    width: 64,
  },
  eyebrow: {
    color: clientColors.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  title: {
    color: clientColors.ink,
    fontSize: 23,
    fontWeight: "800",
    marginTop: 8,
    textAlign: "center",
  },
  subtitle: {
    color: clientColors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: "center",
  },
  notesCard: {
    backgroundColor: clientColors.canvas,
    borderColor: clientColors.line,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 18,
    padding: 13,
  },
  notesTitle: { color: clientColors.heading, fontSize: 13, fontWeight: "800" },
  notes: {
    color: clientColors.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  installHint: {
    color: clientColors.subtle,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 14,
    textAlign: "center",
  },
  updateButton: {
    alignItems: "center",
    backgroundColor: clientColors.primary,
    borderRadius: 13,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 18,
    minHeight: 50,
  },
  updateButtonText: {
    color: clientColors.surface,
    fontSize: 15,
    fontWeight: "800",
  },
  laterButton: {
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
    marginTop: 3,
  },
  laterButtonText: {
    color: clientColors.muted,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: { opacity: 0.78 },
});
