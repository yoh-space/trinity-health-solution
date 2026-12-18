import { OpalChat } from "@/components/education/OpalChat";
import { Guide } from "@/components/marketing/Guide";
export const metadata = {
  title: "Ask Opal Health Guidance | Trinity Health Solution",
  description:
    "Evidence-backed family health guidance grounded in verified Trinity curriculum.",
};

export default function AskOpalPage() {
  return (
    <Guide chat>
      <OpalChat />
    </Guide>
  );
}
