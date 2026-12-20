import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  anyApi,
  type ApiFromModules,
  type FunctionReturnType,
} from "convex/server";
import { useState } from "react";
import type * as backend from "../convex/dashboard";

export type Person = FunctionReturnType<
  ApiFromModules<{ dashboard: typeof backend }>["dashboard"]["listProfiles"]
>[number];
export type Profile = FunctionReturnType<
  ApiFromModules<{ dashboard: typeof backend }>["dashboard"]["getOverview"]
>;
type History = FunctionReturnType<
  ApiFromModules<{ dashboard: typeof backend }>["dashboard"]["listConsents"]
>;
export type Purpose = History[number]["purpose"];
export type Translate = (english: string, amharic: string) => string;
export const labels = (t: Translate) => ({
  details: t("My health profile", "የጤና መገለጫዬ"),
  family: t("Add family member", "የቤተሰብ አባል ያክሉ"),
  measurements: t("Measurements", "መለኪያዎች"),
  privacy: t("Privacy & consent", "ግላዊነት እና ፈቃድ"),
  storage: t("Save and reuse my profile", "መገለጫዬን አስቀምጥ እና እንደገና ተጠቀም"),
  opal: t("Personalize Ask Opal", "የኦፓል መልሶችን ለእኔ አብጅ"),
  consultation: t("Practitioner sharing", "ከጤና ባለሙያ ጋር ማጋራት"),
  name: t("Display name", "ስም"),
  birth: t("Gregorian birth date · YYYY-MM-DD", "የልደት ቀን በፈረንጆች · YYYY-MM-DD"),
  goals: t("Goals, separated by commas", "ግቦችን በኮማ ይለዩ"),
  eating: t("Eating patterns, separated by commas", "የአመጋገብ ልምዶችን በኮማ ይለዩ"),
  height: t("Height (cm)", "ቁመት (ሴሜ)"),
  weight: t("Weight (kg)", "ክብደት (ኪግ)"),
  save: t("Save changes", "ለውጦችን ያስቀምጡ"),
  me: t("Myself", "እኔ"),
  child: t("Child", "ልጅ"),
  adultDependent: t("Adult dependent", "ጥገኛ አዋቂ"),
  authority: t(
    "I am this child’s guardian or have the adult’s permission to create and manage this profile.",
    "የልጁ አሳዳጊ ነኝ ወይም መገለጫውን ለመፍጠርና ለማስተዳደር የአዋቂው ፈቃድ አለኝ።",
  ),
  blocked: t(
    "Enable profile storage in Privacy to save changes.",
    "ለውጦችን ለማስቀመጥ በግላዊነት ውስጥ ፈቃድ ይስጡ።",
  ),
  adultOnly: t(
    "For adults aged 18–100 with a saved birth date. For child growth or complex needs, contact Trinity.",
    "የልደት ቀን ላስቀመጡ ከ18–100 ዓመት ለሆኑ አዋቂዎች። ለልጆች እድገት ትሪኒቲን ያነጋግሩ።",
  ),
  next: t("Next step", "ቀጣይ እርምጃ"),
  feeding: t("Infant feeding", "የሕፃናት አመጋገብ"),
  nutrition: t("Nutrition calculator", "የአመጋገብ ማስያ"),
  review: t("Self-reported · for review", "የተጠቃሚ መረጃ · ለግምገማ"),
  request: t("Request a plan from Trinity", "ከትሪኒቲ የምግብ ዕቅድ ይጠይቁ"),
  history: t("Recent history", "የቅርብ ጊዜ ታሪክ"),
  grant: t("Allow", "ፍቀድ"),
  revoke: t("Withdraw", "ፈቃድ ሰርዝ"),
  off: t("Off", "ጠፍቷል"),
  on: t("On", "በርቷል"),
  language: t("Preferred language", "ተመራጭ ቋንቋ"),
  close: t("Close", "ዝጋ"),
  loading: t("Opening profile…", "መገለጫ በመክፈት ላይ…"),
  familyTitle: t("My family", "ቤተሰቤ"),
  updated: t("Updated", "ተሻሽሏል"),
  noData: t("No entries yet", "ገና መረጃ የለም"),
});
export const explain = (t: Translate) => ({
  storage: t(
    "Save answers for future services. Turning this off also stops both sharing permissions. Existing records remain.",
    "ለወደፊት አገልግሎት መልሶችን ያስቀምጡ። ሲያጠፉ ሁለቱም የማጋራት ፈቃዶች ይቆማሉ። የቀድሞ መረጃ ይቀራል።",
  ),
  opal: t(
    "Let Opal use relevant saved information when you choose personalized help.",
    "የግል እገዛ ሲመርጡ ኦፓል ተዛማጅ መረጃ እንዲጠቀም ይፍቀዱ።",
  ),
  consultation: t(
    "Allow future sharing with your assigned practitioner after you approve a request. Past submissions stay unchanged.",
    "ጥያቄዎን ካጸደቁ በኋላ ለተመደበው ባለሙያ ማጋራት ይፍቀዱ። የቀድሞ ጥያቄዎች አይቀየሩም።",
  ),
});
export type Panel = "details" | "family" | "measurements" | "privacy";
export function useFamily(initial?: string, enabled=true) {
  const { isAuthenticated } = useConvexAuth();
  const people = useQuery(
    anyApi.dashboard.listProfiles,
    enabled && isAuthenticated ? {} : "skip",
  ) as Person[] | undefined;
  const [pick, select] = useState<string | undefined>(initial);
  const active =
    people?.find((p) => p.id === pick) ??
    people?.find((p) => p.kind === "self");
  return { people, active, select };
}
export function useCareDashboard(
  person: Person,
  select: (id: string) => void,
  t: Translate,
  language: string,
) {
  const args = { profileId: person.id };
  const d = anyApi.dashboard;
  const profile = useQuery(d.getOverview, args) as Profile | undefined;
  const history = useQuery(d.listMeasurements, args) as
    | FunctionReturnType<
        ApiFromModules<{
          dashboard: typeof backend;
        }>["dashboard"]["listMeasurements"]
      >
    | undefined;
  const consents = useQuery(d.listConsents, args) as History | undefined;
  const update = useMutation(d.updateProfileBasics),
    measure = useMutation(d.recordMeasurement),
    decide = useMutation(d.setConsent),
    add = useMutation(anyApi.onboarding.createDependent);
  const [panel, setPanel] = useState<Panel>();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [draft, setDraft] = useState({
    displayName: "",
    birthDate: "",
    goals: "",
    eatingPatterns: "",
    language,
    relationship: "child",
    confirmed: false,
    height: "",
    weight: "",
    revision: 0,
  });
  function open(next?: Panel, restored?: typeof draft) {
    setError("");
    setPanel(next);
    setDraft(
      restored ?? {
        displayName: next === "family" ? "" : (profile?.displayName ?? ""),
        birthDate: next === "family" ? "" : (profile?.birthDate ?? ""),
        goals: profile?.goals.join(", ") ?? "",
        eatingPatterns: profile?.eatingPatterns.join(", ") ?? "",
        language: profile?.language ?? language,
        relationship: "child",
        confirmed: false,
        height: "",
        weight: "",
        revision: profile?.revision ?? 0,
      },
    );
  }
  async function save(choice?: { purpose: Purpose; granted: boolean }) {
    if (!profile || busy) return;
    setBusy(true);
    setError("");
    const split = (s: string) =>
      s
        .split(/[,፣]/)
        .map((x) => x.trim())
        .filter(Boolean);
    const basics = {
      displayName: draft.displayName,
      birthDate: draft.birthDate || undefined,
    };
    try {
      if (choice)
        await decide({ ...args, ...choice, revision: profile.revision });
      else if (panel === "family") {
        const id = await add({
          ...basics,
          relationship: draft.relationship,
          authorizationConfirmed: draft.confirmed,
        });
        select(id);
      } else if (panel === "details")
        await update({
          ...args,
          ...basics,
          revision: draft.revision,
          goals: split(draft.goals),
          eatingPatterns: split(draft.eatingPatterns),
          language: draft.language,
        });
      else if (panel === "measurements")
        await measure({
          ...args,
          revision: draft.revision,
          heightCm: Number(draft.height),
          weightKg: Number(draft.weight),
        });
      if (!choice) open();
    } catch {
      setError(
        t(
          "Could not save. Check the date, permissions and values, or reopen to load recent changes.",
          "ማስቀመጥ አልተቻለም። ቀኑን፣ ፈቃዱን እና መረጃውን ያረጋግጡ።",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  const birth = profile?.birthDate;
  const today = new Date().toISOString().slice(0, 10);
  const age = birth
    ? +today.slice(0, 4) -
      +birth.slice(0, 4) -
      Number(today.slice(5) < birth.slice(5))
    : undefined;
  return {
    age,
    adult:
      age !== undefined &&
      age >= 18 &&
      age <= 100 &&
      person.relationship !== "child",
    profile,
    history,
    consents,
    save,
    open,
    panel,
    draft,
    setDraft,
    busy,
    error,
    labels: labels(t),
    help: explain(t),
  };
}
