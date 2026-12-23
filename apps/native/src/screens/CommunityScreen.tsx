import {useAuth} from "@clerk/expo";
import { useState } from "react";
import { Button, Linking, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTrinityStore } from "../store/useTrinityStore";
const channel = "https://t.me/Trinity_health_solution";
export default function CommunityScreen() {
  const {isSignedIn}=useAuth();
  const am = useTrinityStore((s) => s.language) === "am";
  const [failed, fail] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{ paddingTop: insets.top + 32, paddingHorizontal: 24, gap: 20 }}
    >
      <Text
        accessibilityRole="header"
        style={{ fontSize: 24, fontWeight: "700" }}
      >
        {am ? "የትሪኒቲ ማህበረሰብ" : "Trinity community"}
      </Text>
      <Text>
        {am
          ? "በቴሌግራም የጤና ትምህርቶችን ያግኙ። የግል የጤና መረጃ አያጋሩ።"
          : "Follow Trinity on Telegram for health lessons. Keep personal health details out of public channels."}
      </Text>
      <Button
        title={am ? "ቴሌግራም ክፈት" : "Open Telegram"}
        onPress={async () => {
          fail(false);
          try {
            await Linking.openURL(channel);
          } catch {
            fail(true);
          }
        }}
      />
      {failed && (
        <>
          <Text accessibilityRole="alert">
            {am
              ? "አገናኙን ቀድተው በአሳሽ ይክፈቱ።"
              : "Copy this link and open it in your browser."}
          </Text>
          <Text selectable>{channel}</Text>
        </>
      )}
      <Button
        title={am ? "ወደ መነሻ" : "Go home"}
        onPress={() => router.replace(isSignedIn?"/(app)/(tabs)":"/public/home")}
      />
    </View>
  );
}
