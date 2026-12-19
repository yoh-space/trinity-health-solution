import { ClientGate } from "../components/ClientGate";
import Screen from "../screens/OnboardingScreen";
export default function ProtectedScreen() {
  return (
    <ClientGate destination="/onboarding">
      <Screen />
    </ClientGate>
  );
}
