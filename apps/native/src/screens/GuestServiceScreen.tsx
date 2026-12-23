import { useAuth } from "@clerk/expo";
import { useRouter, Redirect, type Href } from "expo-router";
import { useState } from "react";
import { Linking, Text } from "react-native";
import { ServicePage, Action, styles } from "../components/ServicePage";
import { useTrinityStore } from "../store/useTrinityStore";
import { services } from "../constants/serviceRoutes";

export function GuestServiceScreen({
  service,
}: {
  service: "meals" | "care" | "opal";
}) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const am = useTrinityStore((s) => s.language) === "am";
  const saveReturn = useTrinityStore((s) => s.setAuthReturnTo);
  const [failed, fail] = useState(false);
  const path = services[service][4];
  if (isSignedIn) return <Redirect href={path as Href} />;
  return (
    <ServicePage
      title={
        service === "meals"
          ? am
            ? "ሥነ ምግብ"
            : "Nutrition"
          : services[service][am ? 1 : 0]
      }
    >
      {service === "meals" && (
        <>
          <Action
            label={services.calculator[am ? 1 : 0]}
            onPress={() => router.push("/calculator" as Href)}
          />
          <Action
            label={services.infant[am ? 1 : 0]}
            onPress={() => router.push("/public/infant-feeding")}
          />
        </>
      )}
      {service === "care" && (
        <>
          <Text style={styles.body}>
            {am
              ? "ለቀጠሮ በኢሜይል ይጠይቁ። የግል የጤና መረጃ አይላኩ። ለአስቸኳይ እርዳታ ወደ ጤና ተቋም ይሂዱ።"
              : "Ask about appointments by email. Keep medical details private. For urgent care, contact emergency services immediately."}
          </Text>
          <Action
            label={am ? "ለትሪኒቲ ኢሜይል ይላኩ" : "Email Trinity"}
            onPress={() =>
              void Linking.openURL("mailto:support@trinityhealth.et").catch(
                () => fail(true),
              )
            }
          />
          {failed && (
            <Text selectable accessibilityRole="alert" style={styles.body}>
              support@trinityhealth.et
            </Text>
          )}
        </>
      )}
      <Action
        label={services.learn[am ? 1 : 0]}
        onPress={() => router.push("/public/learn")}
      />
      <Action
        label={
          service === "meals"
            ? am
              ? "ለግል የምግብ ዕቅድ ይግቡ"
              : "Sign in for a personal meal plan"
            : service === "care"
              ? am
                ? "ጥያቄ ለመላክና ለመከታተል ይግቡ"
                : "Sign in to send and track a request"
              : am
                ? "ኦፓልን ለመጠየቅ ይግቡ"
                : "Sign in to ask Opal"
        }
        onPress={() => {
          saveReturn(path);
          router.push("/(auth)/sign-in");
        }}
      />
    </ServicePage>
  );
}
