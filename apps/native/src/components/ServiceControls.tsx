import { guides } from "../../../../packages/backend/lib/guides";
import { useState } from "react";
import { Button, View, Text, Modal, ScrollView, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { anyApi } from "convex/server";
import { useMutation, usePaginatedQuery } from "convex/react";
import {
  useAnswers,
  useIntake,
  useReview,
  useSnapshot,
  useOpalPerson,
  type Progress,
} from "../../../../packages/backend/lib/useService";
import type { Person } from "../../../../packages/backend/lib/useCareDashboard";
import { GuestChoiceChip as Chip } from "./public/GuestChoiceChip";
import { useTrinityStore } from "../store/useTrinityStore";
const useAm = () => useTrinityStore((s) => s.language === "am");
const row = { flexDirection: "row", flexWrap: "wrap", gap: 6 } as const;
export function Picker({
  family,
}: {
  family: Pick<ReturnType<typeof useReview>, "people" | "select" | "active">;
}) {
  const am = useAm();
  if (!family.people?.length) return null;
  return (
    <View>
      <ScrollView
        horizontal
        contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}
      >
        {family.people.map((p) => (
          <Chip
            role="radio"
            key={p.id}
            selected={family.active?.id === p.id}
            label={p.displayName || (am ? "እኔ" : "Myself")}
            onPress={() => family.select(p.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
export function Intake({ person }: { person: Person }) {
  const progress = useIntake(person);
  const [open, set] = useState(false);
  const am = useAm();
  if (!progress) return null;
  return (
    <>
      <Button
        title={am ? "አመጋገብና አለርጂ" : "Nutrition and allergies"}
        onPress={() => set(true)}
      />
      {open && (
        <Modal onRequestClose={() => set(false)}>
          <SafeAreaView style={{ flex: 1 }}>
            <Button title={am ? "ዝጋ" : "Close"} onPress={() => set(false)} />
            <Editor key={person.id} person={person} initial={progress} />
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}
function Editor({ person, initial }: { person: Person; initial: Progress }) {
  const am = useAm();
  const a = useAnswers(person, initial, am);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
      <Text accessibilityRole="header">
        {person.displayName || (am ? "እኔ" : "Myself")}
      </Text>
      {a.review.length > 0 && (
        <View>
          {!a.expanded &&
            a.review.map((line) => <Text key={line}>{line}</Text>)}
          <Button title={a.editLabel} onPress={a.toggle} />
        </View>
      )}
      {a.fields.map((f) => (
        <View key={f.key} style={{ gap: 6 }}>
          <Text>{f.title}</Text>
          <View style={row}>
            {f.items.map((i) => (
              <Chip
                key={i.id}
                label={i.label}
                selected={i.id === f.value}
                onPress={() => f.choose(i.id === f.value ? "" : i.id)}
              />
            ))}
          </View>
        </View>
      ))}
      <Text>{am ? "አለርጂ" : "Allergies"}</Text>
      <View style={row}>
        {a.allergyOptions.map((i) => (
          <Chip
            key={i.id}
            selected={i.checked}
            label={i.label}
            onPress={i.toggle}
          />
        ))}
      </View>
      <Text accessibilityLiveRegion="polite">
        {a.error
          ? am
            ? "መረጃው አልተቀመጠም። እንደገና ይክፈቱ።"
            : "Could not save. Check your connection and reopen to review changes."
          : a.done}
      </Text>
      <Button
        disabled={a.busy}
        title={am ? "ረቂቅ አስቀምጥ" : "Save draft"}
        onPress={() => a.submit(false)}
      />
      <Button
        disabled={a.busy}
        title={am ? "አስቀምጥ" : "Save to profile"}
        onPress={() => a.submit(true)}
      />
    </ScrollView>
  );
}
export function Review({
  review: r,
}: {
  review: ReturnType<typeof useReview>;
}) {
  const am = useAm();
  const i = am ? 1 : 0;
  return (
    <View style={{ gap: 8 }}>
      <Picker family={r} />
      <Text>{am ? "አማራጭ ጥያቄዎች" : "Optional guided questions"}</Text>
      <View style={row}>
        {r.services.map((k) => (
          <Chip
            key={k}
            label={guides[k].name[i]}
            selected={r.service === k}
            onPress={() => r.pick(r.service === k ? "" : k)}
          />
        ))}
      </View>
      {r.guide && r.state && (
        <>
          {r.state.entry && (
            <Text>
              {am ? "የመጨረሻ ለውጥ" : "Last updated"} ·{" "}
              {new Date(r.state.entry.updatedAt).toLocaleDateString()}
            </Text>
          )}
          <Text>
            {am
              ? "ምርጫዎች በግል ይቀመጣሉ። ከማያያዝዎ በፊት ያረጋግጡ።"
              : "Each choice saves privately. Review before attaching."}
          </Text>
          {r.guide.questions.map(
            (q) =>
              r.answers[q.key] && (
                <Button
                  key={q.key}
                  disabled={r.busy}
                  title={
                    (am ? "አርትዕ" : "Edit") +
                    " · " +
                    q.options[r.answers[q.key]][i]
                  }
                  onPress={() => r.edit(q.key)}
                />
              ),
          )}
          {r.question && (
            <>
              <Text>{r.question.title[i]}</Text>
              {Object.entries(r.question.options).map(([key, label]) => (
                <Button
                  key={key}
                  disabled={r.busy}
                  title={label[i]}
                  onPress={() => r.answer(key)}
                />
              ))}
            </>
          )}
          {r.state.entry && (
            <Button
              disabled={r.busy}
              title={am ? "መልሶችን አጽዳ" : "Clear saved answers"}
              onPress={() => r.answer()}
            />
          )}
          {r.error && (
            <Text>
              {am ? "አልተቀመጠም" : "Check the latest answers and try again."}
            </Text>
          )}
        </>
      )}
      {r.question && r.state ? null : r.preview ? (
        <>
          {r.preview.fields.map((f) => (
            <Text key={f.label}>
              {f.label} · {f.value}
            </Text>
          ))}
          <Chip
            selected={r.checked}
            onPress={() => r.approve(!r.checked)}
            label={
              am
                ? "የተዘረዘረውን ቅጂ ለባለሙያው አጋራ"
                : "Attach this dated copy for the assigned practitioner"
            }
          />
        </>
      ) : (
        <Text>{am ? "የመገለጫ ቅጂ አልተያያዘም" : "No profile attached"}</Text>
      )}
    </View>
  );
}
export function Snapshot({ id }: { id: string }) {
  const { error, result, read } = useSnapshot(id);
  const am = useAm();
  if (error || result === null)
    return <Text>{am ? "ቅጂ የለም" : "No summary available"}</Text>;
  if (!result)
    return (
      <Button onPress={read} title={am ? "የተጋራ ቅጂ" : "Open shared summary"} />
    );
  return (
    <View>
      <Text>{new Date(result.approvedAt).toLocaleDateString()}</Text>
      {result.fields.map((f) => (
        <Text key={f.label}>
          {f.label} · {f.value}
        </Text>
      ))}
    </View>
  );
}
export function Pantry() {
  const { inputs, active } = useOpalPerson();
  const am = useAm();
  const [open, set] = useState(false);
  if (!inputs || !active || active.kind !== "self") return null;
  return (
    <View>
      <Button
        title={am ? "ያሉኝ ግብዓቶች" : "My pantry"}
        onPress={() => set(!open)}
      />
      {open && <Foods key={active.id} id={active.id} initial={inputs} />}
      <Button
        title={am ? "የምግብ ዕቅድ በድር ክፈት" : "Full meal plan · browser sign-in may be required"}
        onPress={() =>
          Linking.openURL(
            "https://trinityhealthsolution.com.et/nutrition/meal-plans",
          )
        }
      />
    </View>
  );
}
function Foods({
  id,
  initial,
}: {
  id: string;
  initial: { revision: number; pantry?: string[] };
}) {
  const am = useAm();
  const page = usePaginatedQuery(
    anyApi.cookbook.foods,
    {},
    { initialNumItems: 30 },
  );
  const save = useMutation(anyApi.personalization.savePantry);
  const [foods, set] = useState(initial.pantry ?? []);
  const [revision, bump] = useState(initial.revision);
  const [message, show] = useState("");
  const [busy, wait] = useState(false);
  async function submit() {
    wait(true);
    try {
      await save({ profileId: id, revision, foods });
      bump(revision + 1);
      show(am ? "ተቀምጧል" : "Saved");
    } catch {
      show(
        am ? "እንደገና ይክፈቱ" : "Reopen your pantry and review the latest version.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <View>
      <View style={row}>
        {page.results.map((f) => (
          <Chip
            key={f._id}
            label={(am && f.nameAm) || f.canonicalName}
            selected={foods.includes(f._id)}
            onPress={() => {
              show("");
              set(
                foods.includes(f._id)
                  ? foods.filter((x) => x !== f._id)
                  : [...foods, f._id].slice(0, 30),
              );
            }}
          />
        ))}
      </View>
      {page.status === "CanLoadMore" && (
        <Button
          title={am ? "ተጨማሪ" : "More"}
          onPress={() => page.loadMore(30)}
        />
      )}
      <Text>
        {foods.length}/30 · {message}
      </Text>
      <Button
        title={am ? "አጽዳ" : "Clear"}
        onPress={() => {
          set([]);
          show("");
        }}
      />
      <Button
        title={am ? "አስቀምጥ" : "Save pantry"}
        disabled={
          busy || foods.some((x) => !page.results.some((f) => f._id === x))
        }
        onPress={submit}
      />
    </View>
  );
}
