import { useState } from "react";
import LearningScreen from "../screens/LearningScreen";
import { ServicePage, Action } from "../components/ServicePage";
import { useTrinityStore } from "../store/useTrinityStore";
export default function Maternal() {
  const am = useTrinityStore((s) => s.language) === "am";
  const [topic, select] = useState("");
  if (topic) return <LearningScreen initialTopic={topic} onBack={()=>select("")} />;
  return (
    <ServicePage
      title={am ? "ስለ ምን ማወቅ ይፈልጋሉ?" : "What are you interested in?"}
    >
      <Action
        label={am ? "እርግዝና" : "Pregnancy"}
        onPress={() => select("pregnancy")}
      />
      <Action
        label={am ? "ጡት ማጥባት" : "Breastfeeding"}
        onPress={() => select("breastfeeding")}
      />
    </ServicePage>
  );
}
