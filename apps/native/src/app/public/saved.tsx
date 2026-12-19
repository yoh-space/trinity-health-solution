import { ClientGate } from "../../components/ClientGate";
import Screen from "../../screens/SavedLessonsScreen";
export default function ProtectedScreen() {
  return (
    <ClientGate destination="/(app)/(tabs)/saved">
      <Screen />
    </ClientGate>
  );
}
