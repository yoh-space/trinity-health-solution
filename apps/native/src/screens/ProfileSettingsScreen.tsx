import { useBookmarks } from "../../../../packages/backend/lib/useBookmarks";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useUser } from "@clerk/expo";
import * as SecureStore from "expo-secure-store";
import { useQuery } from "convex/react";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  useWindowDimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../convex/_generated/api";
import { AUTHENTICATED_PROFILE_TAB } from "../constants/authRoutes";
import { isStaffRoleId } from "../lib/staffRoles";
import {
  hasSavedOnboardingProfile,
  ONBOARDING_PROFILE_KEY,
} from "../lib/onboarding/secureProfile";
import { useTrinityStore } from "../store/useTrinityStore";

import { clientColors as c } from "../constants/clientColors";
const copy = {
  en: {
    signedIn: "Signed in",
    signIn: "Sign in",
    checkingProfile: "Checking your saved profile details…",
    profileSaved: "Your optional profile is saved to your account.",
    profileSavedOnDevice: "Your profile details are saved on this device.",
    profileSavedOnDeviceNotAccount:
      "Your profile details are saved on this device, not to your account.",
    profileEmpty: "No profile details are saved yet.",
    profileCheckFailed:
      "Couldn’t check for profile details saved on this device.",
    language: "App language",
    saved: "Saved lessons",
    privacy: "Privacy & data",
    clearData: "Clear device data",
    cleared: "Device data cleared.",
    clearFailed: "Could not remove the remembered profile. Please try again.",
    staffPortal: "Staff portal",
    signOut: "Sign out",
    signOutError: "Could not sign out. Check your connection and try again.",
    confirmClearTitle: "Clear device data?",
    confirmClearCopy:
      "This resets the app language to Amharic and removes saved setup answers from this device. Your account stays unchanged.",
    confirmSignOutTitle: "Sign out?",
    confirmSignOutCopy:
      "You’ll return to the family app. Your account profile will remain saved.",
    cancel: "Cancel",
    working: "Please wait…",
  },
  am: {
    signedIn: "ገብተዋል",
    signIn: "ይግቡ",
    checkingProfile: "የተቀመጡ የመገለጫ ዝርዝሮችን በመፈተሽ ላይ…",
    profileSaved: "አማራጭ መገለጫዎ በመለያዎ ውስጥ ተቀምጧል።",
    profileSavedOnDevice: "የመገለጫ ዝርዝሮችዎ በዚህ መሣሪያ ላይ ተቀምጠዋል።",
    profileSavedOnDeviceNotAccount:
      "የመገለጫ ዝርዝሮችዎ በዚህ መሣሪያ ላይ ተቀምጠዋል፤ ወደ መለያዎ አልተቀመጡም።",
    profileEmpty: "እስካሁን ምንም የመገለጫ ዝርዝሮች አልተቀመጡም።",
    profileCheckFailed: "በዚህ መሣሪያ ላይ የተቀመጡ ዝርዝሮችን መፈተሽ አልተቻለም።",
    language: "የመተግበሪያ ቋንቋ",
    saved: "የተቀመጡ ትምህርቶች",
    privacy: "ግላዊነት እና ውሂብ",
    clearData: "የመሣሪያ ውሂብ አጥፋ",
    cleared: "የመሣሪያ ውሂብ ተጸድቷል።",
    clearFailed: "የታወሰውን መገለጫ ማስወገድ አልተቻለም። እንደገና ይሞክሩ።",
    staffPortal: "የሠራተኛ መግቢያ",
    signOut: "ውጣ",
    signOutError: "መውጣት አልተቻለም። ግንኙነትዎን ያረጋግጡና እንደገና ይሞክሩ።",
    confirmClearTitle: "የመሣሪያ ውሂብ ይጠፋ?",
    confirmClearCopy:
      "ይህ በመተግበሪያው ያሉ የቋንቋ ምርጫን ይጀምራል፣ በመሣሪያው የታወሱ መልሶችንም ያስወግዳል። የመለያ መገለጫዎ ይቆያል።",
    confirmSignOutTitle: "ከመለያዎ ይውጡ?",
    confirmSignOutCopy: "ወደ ቤተሰብ መተግበሪያ ይመለሳሉ። የመለያ መገለጫዎ ይቆያል።",
    cancel: "ይቅር",
    working: "በሂደት ላይ…",
  },
} as const;

type ConfirmAction = "clear" | "signOut" | null;
type DeviceProfileState = "checking" | "saved" | "empty" | "unavailable";

export default function ProfileSettingsScreen() {
  const router = useRouter();
  const { isLoaded: authLoaded, isSignedIn, signOut, userId } = useAuth();
  const { isLoaded: userLoaded, user } = useUser();
  const authReady = authLoaded && userLoaded;
  const language = useTrinityStore((state) => state.language);
  const setLanguage = useTrinityStore((state) => state.setLanguage);
  const setAuthReturnTo = useTrinityStore((state) => state.setAuthReturnTo);
  const { savedIds, ready } = useBookmarks();
  const [privacy, showPrivacy] = useState(false);
  const { fontScale, width } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.15;
  const clearLocalData = useTrinityStore((state) => state.clearLocalData);
  const accountProfile = useQuery(
    api.onboarding.getProfile,
    authReady && isSignedIn ? {} : "skip",
  );
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState<"cleared" | null>(null);
  const [deviceProfileState, setDeviceProfileState] =
    useState<DeviceProfileState>("checking");
  const am = language === "am";
  const text = copy[language];
  const displayName =
    user?.fullName || user?.firstName || (am ? "የእኔ መለያ" : "My account");
  const email = user?.primaryEmailAddress?.emailAddress;
  const initial = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase();

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      setDeviceProfileState("checking");

      const loadDeviceProfile = async () => {
        if (Platform.OS === "web") {
          setDeviceProfileState("empty");
          return;
        }

        try {
          const storedProfile = await SecureStore.getItemAsync(
            ONBOARDING_PROFILE_KEY + "." + userId,
          );
          if (!isCurrent) return;
          setDeviceProfileState(
            storedProfile && hasSavedOnboardingProfile(storedProfile)
              ? "saved"
              : "empty",
          );
        } catch {
          if (isCurrent) setDeviceProfileState("unavailable");
        }
      };

      void loadDeviceProfile();
      return () => {
        isCurrent = false;
      };
    }, [userId]),
  );

  const accountProfileSaved = Boolean(isSignedIn && accountProfile);
  const profileStatusLoading =
    !authReady ||
    (isSignedIn && accountProfile === undefined) ||
    deviceProfileState === "checking";
  const profileStatusMessage = profileStatusLoading
    ? text.checkingProfile
    : accountProfileSaved
      ? text.profileSaved
      : deviceProfileState === "saved"
        ? isSignedIn
          ? text.profileSavedOnDeviceNotAccount
          : text.profileSavedOnDevice
        : deviceProfileState === "unavailable"
          ? text.profileCheckFailed
          : text.profileEmpty;
  const openConfirm = (action: Exclude<ConfirmAction, null>) => {
    setActionError("");
    setNotice(null);
    setConfirmAction(action);
  };

  const closeConfirm = () => {
    if (actionBusy) return;
    setActionError("");
    setConfirmAction(null);
  };

  const clearDeviceData = async () => {
    setActionBusy(true);
    setActionError("");
    try {
      if (Platform.OS !== "web") {
        if (userId)
          await SecureStore.deleteItemAsync(
            ONBOARDING_PROFILE_KEY + "." + userId,
          );
        await SecureStore.deleteItemAsync(ONBOARDING_PROFILE_KEY);
      }
      clearLocalData();
      setDeviceProfileState("empty");
      setConfirmAction(null);
      setNotice("cleared");
    } catch {
      setActionError(text.clearFailed);
    } finally {
      setActionBusy(false);
    }
  };

  const confirmSignOut = async () => {
    setActionBusy(true);
    setActionError("");
    try {
      await signOut();
      setAuthReturnTo(null);
      setConfirmAction(null);
      router.replace("/public/home" as Href);
    } catch {
      setActionError(text.signOutError);
    } finally {
      setActionBusy(false);
    }
  };

  const confirmTitle =
    confirmAction === "clear"
      ? text.confirmClearTitle
      : text.confirmSignOutTitle;
  const confirmCopy =
    confirmAction === "clear" ? text.confirmClearCopy : text.confirmSignOutCopy;

  const staffLink =
    authReady &&
    (!isSignedIn ||
      user?.primaryEmailAddress?.emailAddress?.toLowerCase() ===
        "yohansdam@gmail.com" ||
      user?.primaryEmailAddress?.emailAddress?.toLowerCase() ===
        "yashaknike@gmail.com" ||
      isStaffRoleId(user?.publicMetadata.role));
  function signIn() {
    setAuthReturnTo(AUTHENTICATED_PROFILE_TAB);
    router.push("/(auth)/sign-in" as Href);
  }
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={s.page}>
      <ScrollView contentContainerStyle={s.content}>
        <Text accessibilityRole="header" style={s.title}>
          {am ? "መገለጫ" : "Profile"}
        </Text>
        {!authReady ? (
          <ActivityIndicator
            style={s.loading}
            accessibilityLabel={text.working}
            color={c.primary}
          />
        ) : (
          <>
            <View style={s.identity}>
              <View
                style={[s.avatar, stacked && s.smallAvatar]}
                accessible={false}
              >
                {isSignedIn ? (
                  <Text allowFontScaling={false} style={s.initial}>
                    {initial}
                  </Text>
                ) : (
                  <Ionicons name="person-outline" size={24} color={c.primary} />
                )}
              </View>
              <View style={s.flex}>
                <Text style={s.name}>
                  {isSignedIn ? displayName : am ? "እንግዳ" : "Guest"}
                </Text>
                <Text style={s.detail} selectable={!!isSignedIn}>
                  {isSignedIn
                    ? email || text.signedIn
                    : am
                      ? "ትምህርቶችን ለማስቀመጥ ይግቡ።"
                      : "Sign in to save lessons."}
                </Text>
              </View>
              {!isSignedIn && (
                <Pressable
                  accessibilityRole="button"
                  onPress={signIn}
                  style={({ pressed }) => [s.login, pressed && s.dim]}
                >
                  <Text style={s.white}>{text.signIn}</Text>
                </Pressable>
              )}
            </View>
            <View style={s.group}>
              {isSignedIn && (
                <Row
                  icon="heart-outline"
                  label={am ? "የጤና መገለጫዬ" : "Health profile"}
                  onPress={() => router.push("/(app)/health-profile" as Href)}
                />
              )}
              <Row
                icon="grid-outline"
                label={am ? "አገልግሎት ይምረጡ" : "Choose a service"}
                onPress={() =>
                  router.push("/onboarding?source=profile" as Href)
                }
              />
              {isSignedIn && (
                <Row
                  icon="bookmark-outline"
                  label={text.saved}
                  value={ready ? String(savedIds.length) : "…"}
                  onPress={() => router.push("/(app)/(tabs)/saved" as Href)}
                />
              )}
              {isSignedIn && (
                <Row
                  icon="document-text-outline"
                  label={am ? "የእኔ ማስታወሻዎች" : "My notes"}
                  onPress={() => router.push("/(app)/notes" as Href)}
                />
              )}
              <Row
                icon="people-outline"
                label={am ? "ማህበረሰብ" : "Community"}
                onPress={() =>
                  router.push(
                    (isSignedIn
                      ? "/(app)/(tabs)/community"
                      : "/public/community") as Href,
                  )
                }
              />
            </View>
          </>
        )}
        <Text accessibilityRole="header" style={s.section}>
          {am ? "ቅንብሮች" : "Settings"}
        </Text>
        <View style={s.group}>
          <View style={[s.language, stacked && s.stacked]}>
            <Text style={[s.label, !stacked && s.flex]}>{text.language}</Text>
            <View
              style={s.switch}
              accessibilityRole="radiogroup"
              accessibilityLabel={text.language}
            >
              {(["am", "en"] as const).map((code) => (
                <Pressable
                  key={code}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: language === code }}
                  onPress={() => setLanguage(code)}
                  style={({ pressed }) => [
                    s.option,
                    language === code && s.active,
                    pressed && s.dim,
                  ]}
                >
                  <Text style={language === code ? s.white : s.optionText}>
                    {code === "am" ? "አማርኛ" : "English"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Row
            icon="shield-checkmark-outline"
            label={text.privacy}
            expanded={privacy}
            onPress={() => showPrivacy(!privacy)}
          />
          {privacy && (
            <View style={s.privacy}>
              <Text style={s.detail}>{profileStatusMessage}</Text>
              {notice && (
                <Text accessibilityLiveRegion="polite" style={s.link}>
                  {text.cleared}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={!authReady}
                onPress={() => openConfirm("clear")}
                style={({ pressed }) => [s.inline, pressed && s.dim]}
              >
                <Ionicons name="trash-outline" size={18} color={c.danger} />
                <Text style={s.dangerText}>{text.clearData}</Text>
              </Pressable>
            </View>
          )}
          {staffLink && (
            <Row
              icon="briefcase-outline"
              label={text.staffPortal}
              onPress={() => router.push("/staff-portal" as Href)}
            />
          )}
        </View>
        {authReady && isSignedIn && (
          <Pressable
            accessibilityRole="button"
            onPress={() => openConfirm("signOut")}
            style={({ pressed }) => [s.inline, s.logout, pressed && s.dim]}
          >
            <Ionicons name="log-out-outline" size={21} color={c.muted} />
            <Text style={s.logoutText}>{text.signOut}</Text>
          </Pressable>
        )}
      </ScrollView>
      <Modal
        visible={!!confirmAction}
        transparent
        animationType="none"
        onRequestClose={closeConfirm}
      >
        <View style={s.overlay}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={closeConfirm}
          />
          <View accessibilityViewIsModal style={s.dialog}>
            <ScrollView contentContainerStyle={s.dialogContent}>
              <Text accessibilityRole="header" style={s.name}>
                {confirmTitle}
              </Text>
              <Text style={s.detail}>{confirmCopy}</Text>
              {!!actionError && (
                <Text accessibilityRole="alert" style={s.dangerText}>
                  {actionError}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={actionBusy}
                accessibilityState={{ busy: actionBusy, disabled: actionBusy }}
                onPress={
                  confirmAction === "clear" ? clearDeviceData : confirmSignOut
                }
                style={({ pressed }) => [
                  s.login,
                  confirmAction === "clear" && s.danger,
                  (pressed || actionBusy) && s.dim,
                ]}
              >
                <Text style={s.white}>
                  {actionBusy
                    ? text.working
                    : confirmAction === "clear"
                      ? text.clearData
                      : text.signOut}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={actionBusy}
                onPress={closeConfirm}
                style={({ pressed }) => [s.cancel, pressed && s.dim]}
              >
                <Text style={s.link}>{text.cancel}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Row({
  icon,
  label,
  onPress,
  value,
  expanded,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  value?: string;
  expanded?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? label + ", " + value : label}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <Ionicons name={icon} color={c.primary} size={21} />
      <Text style={[s.label, s.flex]}>{label}</Text>
      {value && <Text style={s.count}>{value}</Text>}
      <Ionicons
        name={
          expanded === undefined
            ? "chevron-forward"
            : expanded
              ? "chevron-up"
              : "chevron-down"
        }
        size={17}
        color={c.muted}
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.canvas },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 600,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 52,
  },
  title: { fontSize: 31, fontWeight: "700", color: c.ink, letterSpacing: -0.6 },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 24,
    flexWrap: "wrap",
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: c.sage,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.line,
  },
  smallAvatar: { width: 48, height: 48 },
  initial: { fontSize: 19, fontWeight: "700", color: c.primary },
  name: { fontSize: 20, fontWeight: "700", color: c.ink },
  detail: { fontSize: 14, lineHeight: 21, color: c.muted, marginTop: 3 },
  flex: { flex: 1, minWidth: 0 },
  group: {
    backgroundColor: c.surface,
    borderRadius: 20,
    borderColor: c.line,
    borderWidth: 1,
    overflow: "hidden",
  },
  section: {
    fontSize: 19,
    fontWeight: "700",
    color: c.ink,
    marginTop: 26,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
    minHeight: 58,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.line,
  },
  label: { fontSize: 16, fontWeight: "500", color: c.ink, lineHeight: 23 },
  count: {
    backgroundColor: c.sage,
    color: c.heading,
    fontWeight: "600",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 14,
    overflow: "hidden",
  },
  language: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.line,
  },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  switch: {
    flexDirection: "row",
    borderRadius: 15,
    padding: 3,
    backgroundColor: c.canvas,
    flexWrap: "wrap",
  },
  option: {
    minHeight: 44,
    minWidth: 70,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
    borderRadius: 12,
    flexGrow: 1,
  },
  active: { backgroundColor: c.primary },
  optionText: { color: c.body, fontWeight: "600", fontSize: 14 },
  white: {
    color: c.surface,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  privacy: { paddingHorizontal: 18, paddingBottom: 6, gap: 6 },
  inline: {
    flexDirection: "row",
    gap: 10,
    minHeight: 48,
    alignItems: "center",
    paddingVertical: 10,
  },
  logout: { alignSelf: "center", marginTop: 15 },
  logoutText: { fontWeight: "600", fontSize: 16, color: c.muted },
  login: {
    backgroundColor: c.primary,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
  },
  link: { fontWeight: "600", color: c.primary, fontSize: 16 },
  loading: { marginVertical: 32 },
  pressed: { backgroundColor: c.sage },
  dim: { opacity: 0.7 },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    padding: 20,
  },
  dialog: {
    backgroundColor: c.surface,
    borderRadius: 24,
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    maxHeight: "86%",
  },
  dialogContent: { padding: 22, gap: 14 },
  danger: { backgroundColor: c.danger },
  dangerText: {
    fontSize: 15,
    fontWeight: "600",
    color: c.danger,
    flexShrink: 1,
  },
  cancel: { minHeight: 48, justifyContent: "center", alignItems: "center" },
});
export const profileStyles = StyleSheet.create({
  cardSummary: s.detail,
  cardTitle: s.name,
  privacyCard: {
    backgroundColor: c.surface,
    padding: 16,
    borderRadius: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: c.line,
  },
  profileStatus: {
    padding: 12,
    backgroundColor: c.canvas,
    borderColor: c.line,
    borderWidth: 1,
    borderRadius: 12,
    color: c.ink,
  },
  secondaryButton: {
    minHeight: 48,
    padding: 12,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: c.sage,
  },
  secondaryButtonText: s.link,
});
