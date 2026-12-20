import { Intake } from "../../components/ServiceControls";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import {
  View,
  ScrollView,
  Pressable,
  Text,
  TextInput,
  Switch,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { profileStyles as s } from "../../screens/ProfileSettingsScreen";
import { useTrinityStore } from "../../store/useTrinityStore";
import {
  useFamily,
  useCareDashboard,
  labels,
  type Person,
} from "../../../../../packages/backend/lib/useCareDashboard";

function useText() {
  const lang = useTrinityStore((state) => state.language);
  const t = (en: string, am: string) => (lang === "am" ? am : en);
  return { t, lang, l: labels(t) };
}
function Action({
  label,
  press,
  disabled = false,
  selected,
}: {
  label: string;
  press: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={press}
      style={[s.secondaryButton, { opacity: disabled ? 0.55 : 1 }]}
    >
      <Text style={s.secondaryButtonText}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}
export default function HealthProfile() {
  const { people, active, select } = useFamily();
  const { l } = useText();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14 }}>
        <Action label={l.close} press={() => router.back()} />
        <Text accessibilityRole="header" style={s.cardTitle}>
          {l.familyTitle}
        </Text>
        {people?.map((p) => (
          <Action
            key={p.id}
            label={p.displayName || l.me}
            press={() => select(p.id)}
            selected={active?.id === p.id}
          />
        ))}
        {active ? (
          <Profile key={active.id} person={active} select={select} />
        ) : (
          <Text>{l.loading}</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
function Profile({
  person,
  select,
}: {
  person: Person;
  select: (id: string) => void;
}) {
  const router = useRouter();
  const { t, lang, l } = useText();
  const {
    profile: p,
    history,
    consents,
    save,
    open,
    panel,
    draft,
    setDraft,
    busy,
    error,
    adult,
    help,
  } = useCareDashboard(person, select, t, lang);
  const key = "care-draft." + person.id;
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!p || checked || Platform.OS === "web") return;
    let live = true;
    async function restore() {
      try {
        const raw = await SecureStore.getItemAsync(key);
        if (!raw || !live || panel) return;
        const saved = JSON.parse(raw);
        if (
          p?.storage &&
          saved.draft?.revision === p.revision &&
          ["measurements", "details"].includes(saved.panel) &&
          Date.now() - saved.at < 86400000
        ) {
          open(saved.panel, saved.draft);
        }
      } catch {
        /* Local drafts are optional. */
      } finally {
        if (live) setChecked(true);
      }
    }
    void restore();
    return () => {
      live = false;
    };
  }, [checked, key, p, panel, open]);
  useEffect(() => {
    if (!checked || Platform.OS === "web") return;
    if (!p?.storage || !(panel === "measurements" || panel === "details")) {
      void SecureStore.deleteItemAsync(key).catch(() => {});
      return;
    }
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "background")
        void SecureStore.setItemAsync(
          key,
          JSON.stringify({ panel, draft, at: Date.now() }),
        ).catch(() => {});
    });
    return () => listener.remove();
  }, [checked, key, p?.storage, panel, draft]);
  if (!p || !history || !consents) return <Text>{l.loading}</Text>;
  const date = (n: number) =>
    new Date(n).toLocaleDateString(lang === "am" ? "am-ET" : "en-GB");
  const input = (
    key:
      | "displayName"
      | "birthDate"
      | "height"
      | "weight"
      | "goals"
      | "eatingPatterns",
    label: string,
  ) => (
    <View>
      <Text style={s.cardSummary}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={
          key === "height" || key === "weight" ? "decimal-pad" : "default"
        }
        style={[s.profileStatus, { minHeight: 48 }]}
        value={draft[key]}
        onChangeText={(value) => setDraft({ ...draft, [key]: value })}
      />
    </View>
  );
  const close = () => {
    if (!busy) open();
  };
  return (
    <>
      <View style={s.privacyCard}>
        <Text accessibilityRole="header" style={s.cardTitle}>
          {p.displayName || l.me}
        </Text>
        <Text style={s.cardSummary}>
          {person.kind === "self"
            ? l.me
            : person.relationship === "child"
              ? t("Guardian confirmed", "አሳዳጊ ተረጋግጧል")
              : t("Adult permission confirmed", "የአዋቂ ፈቃድ ተረጋግጧል")}{" "}
          · {l.updated} {date(p.updatedAt)}
        </Text>
        <Text>{p.goals.join(" · ")}</Text>
        {history[0] && (
          <Text>
            {history[0].heightCm} cm · {history[0].weightKg} kg
          </Text>
        )}
        <Text style={s.cardSummary}>
          {l.next} · {l[p.next]}
        </Text>
      </View>
      {(["details", "measurements", "privacy", "family"] as const).map((k) => (
        <Action key={k} label={l[k]} press={() => open(k)} />
      ))}
      {person.relationship === "child" && (
        <Action
          label={l.feeding}
          press={() =>
            router.push({
              pathname: "/public/infant-feeding",
              params: { person: person.id },
            })
          }
        />
      )}
      <Intake person={person} key={person.id} />
      <Action
        label={l.request}
        press={() =>
          router.push({
            pathname: "/(app)/(tabs)/care",
            params: { person: person.id },
          })
        }
      />
      <Modal
        visible={!!panel}
        presentationStyle="pageSheet"
        animationType="slide"
        onRequestClose={close}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ padding: 20, gap: 16 }}
          >
            <Action label={l.close} press={close} disabled={busy} />
            {panel && (
              <Text style={s.cardTitle} accessibilityRole="header">
                {l[panel]} · {person.displayName || l.me}
              </Text>
            )}
            {panel === "privacy" ? (
              consents.map(({ purpose, history: events }) => {
                const on = !!events[0]?.granted;
                return (
                  <View key={purpose} style={s.privacyCard}>
                    <Text style={s.cardTitle}>{l[purpose]}</Text>
                    <Text>{help[purpose]}</Text>
                    <Switch
                      accessibilityLabel={l[purpose]}
                      disabled={
                        busy || (!p.storage && purpose !== "storage" && !on)
                      }
                      value={on}
                      onValueChange={(granted) =>
                        void save({ purpose, granted })
                      }
                    />
                    {events.map((e, i) => (
                      <Text key={i}>
                        {date(e.recordedAt)} · {e.granted ? l.on : l.off} ·{" "}
                        {e.version}
                      </Text>
                    ))}
                  </View>
                );
              })
            ) : panel !== "family" && !p.storage ? (
              <>
                <Text>{l.blocked}</Text>
                <Action label={l.privacy} press={() => open("privacy")} />
              </>
            ) : (
              <>
                {panel === "measurements" ? (
                  <>
                    <Text>{l.adultOnly}</Text>
                    {adult ? (
                      <>
                        {input("height", l.height)}
                        {input("weight", l.weight)}
                        <Text>100–250 cm · 25–300 kg</Text>
                      </>
                    ) : (
                      <Action label={l.details} press={() => open("details")} />
                    )}
                  </>
                ) : (
                  <>
                    {input("displayName", l.name)}
                    {input("birthDate", l.birth)}
                    {panel === "family" ? (
                      <>
                        {(["child", "adultDependent"] as const).map((k) => (
                          <Action
                            key={k}
                            label={l[k]}
                            selected={draft.relationship === k}
                            press={() =>
                              setDraft({
                                ...draft,
                                relationship: k,
                                confirmed: false,
                              })
                            }
                          />
                        ))}
                        <Text>{l.authority}</Text>
                        <Switch
                          accessibilityLabel={l.authority}
                          value={draft.confirmed}
                          onValueChange={(confirmed) =>
                            setDraft({ ...draft, confirmed })
                          }
                        />
                      </>
                    ) : (
                      <>
                        {input("goals", l.goals)}
                        {input("eatingPatterns", l.eating)}
                        <Text>{l.language}</Text>
                        {["am", "en"].map((k) => (
                          <Action
                            key={k}
                            label={k === "am" ? "አማርኛ" : "English"}
                            selected={draft.language === k}
                            press={() => setDraft({ ...draft, language: k })}
                          />
                        ))}
                      </>
                    )}
                  </>
                )}
                {(panel !== "measurements" || adult) && (
                  <Action
                    disabled={busy || (panel === "family" && !draft.confirmed)}
                    label={l.save}
                    press={() => void save()}
                  />
                )}
              </>
            )}
            {error && <Text accessibilityRole="alert">{error}</Text>}
            {panel === "measurements" && (
              <>
                <Text style={s.cardTitle}>{l.history}</Text>
                {history.map((h) => (
                  <View key={h.id} style={s.privacyCard}>
                    <Text>
                      {h.heightCm} cm · {h.weightKg} kg
                    </Text>
                    <Text>
                      {date(h.recordedAt)} ·{" "}
                      {h.source === "client"
                        ? l.details
                        : t("Onboarding", "ምዝገባ")}
                    </Text>
                    <Text>{l.review}</Text>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
