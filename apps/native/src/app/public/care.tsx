import { ClientGate } from "../../components/ClientGate";
import Screen from "../../screens/CareRequestScreen";
export default function ProtectedCare() {
  return (
    <ClientGate destination="/(app)/(tabs)/care">
      <Screen />
    </ClientGate>
  );
}
