import {clientColors as c} from "../../../constants/clientColors";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import OpalFloatingButton from "../../../components/OpalFloatingButton";
import { useTrinityStore } from "../../../store/useTrinityStore";

export default function TrinityTabs() {
  const insets = useSafeAreaInsets();
  const language = useTrinityStore((state) => state.language);
  const am = language === "am";
  const titles: Record<string, string> = am
    ? {
        index: "መነሻ",
        learn: "ትምህርት",
        food: "ምግብ",
        care: "እንክብካቤ",
        profile: "መገለጫ",
        community: "ማህበረሰብ",
      }
    : {
        index: "Home",
        learn: "Learn",
        food: "Nutrition",
        care: "Care",
        profile: "Profile",
        community: "Community",
      };

  const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    index: "home-outline",
    learn: "library-outline",
    food: "restaurant-outline",
    care: "heart-outline",
    profile: "person-outline",
    community: "chatbubble-ellipses-outline",
  };

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: c.primary,
          tabBarInactiveTintColor: c.muted,
          tabBarStyle: {
            backgroundColor: c.surface,
            borderTopColor: c.line,
            height: 66 + insets.bottom,
            paddingBottom: 8 + insets.bottom,
            paddingTop: 7,
          },
          tabBarLabelStyle: { fontWeight:"600", fontSize: 12 },
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              color={color}
              name={icons[route.name] ?? "ellipse-outline"}
              size={size}
            />
          ),
          title: titles[route.name] ?? "",
        })}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="learn" options={{href:null}} />
        <Tabs.Screen name="food" />
        <Tabs.Screen name="care" />
        <Tabs.Screen name="community" options={{href:null}} />
        <Tabs.Screen name="profile" />
        <Tabs.Screen name="saved" options={{ href: null }} />
        <Tabs.Screen name="opal" options={{ href: null }} />
      </Tabs>
      <OpalFloatingButton href="/(app)/(tabs)/opal" />

    </View>
  );
}
