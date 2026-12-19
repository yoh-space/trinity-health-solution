import { ClientGate } from "../../components/ClientGate";
import Screen from "../../screens/FoodIdeasScreen";
export default function ProtectedScreen() {
  return (
    <ClientGate destination="/(app)/(tabs)/food">
      <Screen />
    </ClientGate>
  );
}
