import { clientColors as c } from "../../constants/clientColors";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import OpalFloatingButton from "../../components/OpalFloatingButton";
import { useTrinityStore } from "../../store/useTrinityStore";

export default function PublicTabs() {
  const language = useTrinityStore((state) => state.language);
  const insets = useSafeAreaInsets();
  const am = language === "am";

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={({ route }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            home: "home-outline",
            learn: "book-outline",
            food: "restaurant-outline",
            care: "heart-outline",
            saved: "bookmark-outline",
            opal: "chatbubble-ellipses-outline",
            profile: "person-outline",
          };
          const titles: Record<string, string> = am
            ? {
                home: "መነሻ",
                learn: "ትምህርት",
                food: "ምግብ",
                care: "እንክብካቤ",
                profile: "መገለጫ",
              }
            : {
                home: "Home",
                learn: "Learn",
                food: "Nutrition",
                care: "Care",
                profile: "Profile",
              };

          return {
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
            tabBarLabelStyle: { fontWeight: "600", fontSize: 12 },
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                color={color}
                name={icons[route.name] ?? "ellipse-outline"}
                size={size}
              />
            ),
            title: titles[route.name] ?? "",
          };
        }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="learn" options={{ href: null }} />
        <Tabs.Screen name="food" />
        <Tabs.Screen name="care" />
        <Tabs.Screen name="profile" />
        <Tabs.Screen name="saved" options={{ href: null }} />
        <Tabs.Screen name="opal" options={{ href: null }} />
        <Tabs.Screen name="community" options={{ href: null }} />
        <Tabs.Screen name="settings" options={{ href: null }} />
        <Tabs.Screen name="infant-feeding" options={{ href: null }} />
        <Tabs.Screen
          name="article/[articleId]"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
      </Tabs>
      <OpalFloatingButton href="/public/opal" />
    </View>
  );
}
