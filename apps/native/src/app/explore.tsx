import { useAuth } from "@clerk/expo";
import { Redirect, type Href } from "expo-router";
import { resolveExploreRoute } from "../constants/authRoutes";

export default function ExploreRedirect() {
  const { isLoaded, isSignedIn } = useAuth();
  const destination = resolveExploreRoute(isLoaded, isSignedIn);

  if (!destination) return null;

  return <Redirect href={destination as Href} />;
}
