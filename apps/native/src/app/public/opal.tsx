import { ClientGate } from "../../components/ClientGate";
import Screen from "../../screens/OpalScreen";
export default function ProtectedScreen() {
  return (
    <ClientGate destination="/(app)/(tabs)/opal">
      <Screen />
    </ClientGate>
  );
}
