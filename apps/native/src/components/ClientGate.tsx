import { useAuth } from "@clerk/expo";
import { useConvexAuth, useQuery, useMutation } from "convex/react";
import { api } from "@packages/backend/convex/_generated/api";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useEffect, Fragment, type ReactNode } from "react";
import { Text, View, Button } from "react-native";
import { useTrinityStore } from "../store/useTrinityStore";
import type { AuthReturnRoute } from "../constants/authRoutes";

export function ClientGate({
  children,
  destination,
}: {
  children: ReactNode;
  destination?: AuthReturnRoute;
}) {
  const { userId, isLoaded, signOut } = useAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const verified = useQuery(
    api.onboarding.canUseCare,
    isAuthenticated ? {} : "skip",
  );
  const ensure = useMutation(api.onboarding.ensureHealthProfile);
  const setReturn = useTrinityStore((s) => s.setAuthReturnTo);
  const router = useRouter();
  useFocusEffect(
    useCallback(() => {
      if (!isLoaded) return;
      if (!userId) {
        setReturn(destination ?? null);
        router.replace("/(auth)/sign-in");
      } else setReturn(null);
    }, [userId, isLoaded, router, setReturn, destination]),
  );
  useEffect(() => {
    if (verified && userId)
      void ensure({}).catch(() => console.warn("Health profile sync pending"));
  }, [verified, userId, ensure]);
  if (!userId || isLoading || (isAuthenticated && verified === undefined))
    return null;
  if (!verified)
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
        <Text>
          Check your verified email and sign in again. If this continues,
          contact Trinity.
        </Text>
        <Button title="Sign out" onPress={() => void signOut()} />
      </View>
    );
  return <Fragment key={userId}>{children}</Fragment>;
}
