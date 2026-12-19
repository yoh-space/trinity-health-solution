import { Stack } from "expo-router";
import { ClientGate } from "../../components/ClientGate";
export default function AppLayout() {
  return (
    <ClientGate>
      <Stack screenOptions={{ headerShown: false }} />
    </ClientGate>
  );
}
