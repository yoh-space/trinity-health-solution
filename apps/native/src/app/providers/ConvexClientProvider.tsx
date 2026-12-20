import { useTrinityStore } from "../../store/useTrinityStore";
import { useEffect, type ReactNode } from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { StyleSheet, Text, View } from "react-native";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL?.trim();
const clerkPublishableKey =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();

function isClerkPublishableKey(value: string | undefined) {
  return Boolean(value && /^pk_(test|live)_[A-Za-z0-9_-]{20,}$/.test(value));
}

const validClerkPublishableKey = isClerkPublishableKey(clerkPublishableKey)
  ? clerkPublishableKey
  : null;
const validConvexUrl =
  convexUrl && /^https:\/\/[^\s]+\.convex\.cloud\/?$/.test(convexUrl)
    ? convexUrl
    : null;

const configurationError = !validClerkPublishableKey
  ? "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is missing or invalid."
  : !validConvexUrl
    ? "EXPO_PUBLIC_CONVEX_URL is missing or invalid."
    : null;

const convex = validConvexUrl ? new ConvexReactClient(validConvexUrl) : null;

function useTrinityAuth() {
  const clerk = useAuth();
  useEffect(() => {
    if(clerk.isLoaded && !clerk.userId && !useTrinityStore.getState().authReturnTo) useTrinityStore.setState({pendingLesson:null});
  }, [clerk.isLoaded,clerk.userId]);
  return {
    ...clerk,
    getToken: ({ skipCache }: { skipCache?: boolean }) => {
      const claims = clerk.sessionClaims;
      return clerk.getToken(
        claims?.aud === "convex" &&
          claims.email_verified === true &&
          claims.email
          ? { skipCache }
          : { template: "convex", skipCache },
      );
    },
  };
}

export default function ConvexClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  if (configurationError || !convex || !validClerkPublishableKey) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mobile configuration required</Text>
        <Text style={styles.body}>{configurationError}</Text>
        <Text style={styles.body}>
          Create apps/native/.env.local from apps/native/.example.env, add the
          real Clerk publishable key and Convex URL, then restart Expo with:
          pnpm --filter native-app start -- --clear
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider
      publishableKey={validClerkPublishableKey}
      tokenCache={tokenCache}
    >
      <ConvexProviderWithClerk client={convex} useAuth={useTrinityAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F7FAF7",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  title: {
    color: "#183B2D",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
  },
  body: {
    color: "#53645A",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
});
