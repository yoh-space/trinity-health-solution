import { ClientGate } from "../../components/ClientGate";
import Screen from "../../screens/InfantFeedingScreen";
export default function ProtectedScreen() {
  return (
    <ClientGate destination="/public/infant-feeding">
      <Screen />
    </ClientGate>
  );
}
