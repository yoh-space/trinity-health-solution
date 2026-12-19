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
  const [opening, setOpening] = useState(false);
  const isMounted = useRef(true);
  const isChecking = useRef(false);

  const check = useCallback(async () => {
    if (isChecking.current) return;
    isChecking.current = true;
    const result = await checkForAppUpdate();
    if (isMounted.current) {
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
    const url = getUpdateActionUrl(update);
    try {
      let opened = false;
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
        opened = true;
      } else if (url !== update.releaseUrl && (await Linking.canOpenURL(update.releaseUrl))) {
        await Linking.openURL(update.releaseUrl);
        opened = true;
      }
      if (opened) setUpdate(null);
    } catch {
      if (url !== update.releaseUrl) {
        try {
          await Linking.openURL(update.releaseUrl);
          setUpdate(null);
        } catch {
          // Keep the prompt open so the user can try again.
        }
      }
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
            <View style={styles.iconCircle}>
              <Ionicons name="cloud-download-outline" size={28} color="#087A3D" />
            </View>
            <Text style={styles.eyebrow}>TRINITY HEALTH SOLUTION</Text>
            <Text style={styles.title}>A new version is ready</Text>
            <Text style={styles.subtitle}>
              Update from version {getCurrentAppVersion()} to version {update?.version ?? ""} for the latest improvements and fixes.
            </Text>

            {releaseNotes ? (
              <View style={styles.notesCard}>
                <Text style={styles.notesTitle}>What’s new</Text>
                <Text style={styles.notes}>{releaseNotes}</Text>
              </View>
            ) : null}

            <Text style={styles.installHint}>
              {"Android downloads the APK in your browser. iPhone users will be taken to the release page."}
            </Text>

            <Pressable
              style={({ pressed }) => [styles.updateButton, pressed && styles.pressed]}
              onPress={openUpdate}
              accessibilityRole="button"
              accessibilityLabel="Download the latest Trinity Health Solution update"
            >
              {opening ? <ActivityIndicator color="#fff" /> : <Ionicons name="download-outline" size={19} color="#fff" />}
              <Text style={styles.updateButtonText}>Update now</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.laterButton, pressed && styles.pressed]}
              onPress={() => setUpdate(null)}
              accessibilityRole="button"
              accessibilityLabel="Dismiss update"
            >
              <Text style={styles.laterButtonText}>Maybe later</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(5, 26, 15, 0.58)",
    flex: 1,
    justifyContent: "center",
    padding: 22,
  },
  safeArea: { justifyContent: "center", width: "100%" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    elevation: 18,
    maxHeight: "90%",
    padding: 24,
    shadowColor: "#052516",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
  },
  iconCircle: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "#E8F5EC",
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    marginBottom: 14,
    width: 64,
  },
  eyebrow: {
    color: "#087A3D",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  title: {
    color: "#123B27",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 8,
    textAlign: "center",
  },
  subtitle: {
    color: "#527061",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: "center",
  },
  notesCard: {
    backgroundColor: "#F4F9F5",
    borderColor: "#D8EBDD",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 18,
    padding: 13,
  },
  notesTitle: { color: "#1A5737", fontSize: 13, fontWeight: "800" },
  notes: { color: "#426653", fontSize: 13, lineHeight: 19, marginTop: 5 },
  installHint: {
    color: "#71877A",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 14,
    textAlign: "center",
  },
  updateButton: {
    alignItems: "center",
    backgroundColor: "#087A3D",
    borderRadius: 13,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 18,
    minHeight: 50,
  },
  updateButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  laterButton: { alignItems: "center", minHeight: 44, justifyContent: "center", marginTop: 3 },
  laterButtonText: { color: "#527061", fontSize: 14, fontWeight: "700" },
  pressed: { opacity: 0.78 },
});
