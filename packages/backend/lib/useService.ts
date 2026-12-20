import { guides, availableGuides } from "./guides";
import type { Id } from "../convex/_generated/dataModel";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { useFamily, type Person } from "./useCareDashboard";
import { choices, headings, allergens } from "./profileOptions";
type Field = keyof typeof choices;
export type Answers = Partial<Record<Field, string>> & { allergens: string[] };
export type Progress = {
  revision: number;
  version: number;
  child: boolean;
  saved?: Answers;
  draft?: Answers;
};
export type Scope = { profileId: Id<"healthProfiles">; revision: number };
type Preview = Scope & { fields: { label: string; value: string }[] };
export function useIntake(person: Person) {
  return useQuery(anyApi.personalization.progress, { profileId: person.id }) as
    | Progress
    | null
    | undefined;
}
export function useAnswers(person: Person, initial: Progress, am: boolean) {
  const report = useMutation(anyApi.serviceMetrics.report);
  const dirty = useRef(false);
  useEffect(
    () => () => {
      if (dirty.current) void report({ event: "leftUnsaved" }).catch(() => {});
    },
    [report],
  );
  const [answers, set] = useState<Answers>(
    initial.draft ?? initial.saved ?? { allergens: [] },
  );
  const [busy, working] = useState(false);
  const [error, fail] = useState(false);
  const [done, complete] = useState("");
  const save = useMutation(anyApi.personalization.saveIntake);
  const lang = am ? 1 : 0;
  const fields = (Object.keys(choices) as Field[])
    .filter((k) =>
      initial.child
        ? ["feeding", "diet", "budget"].includes(k)
        : k !== "feeding",
    )
    .map((k) => ({
      key: k,
      title: headings[k][lang],
      value: answers[k] ?? "",
      items: Object.entries(choices[k]).map(([id, label]) => ({
        id,
        label: label[lang],
      })),
      choose: (v: string) => {
        if (busy) return;
        dirty.current = true;
        complete("");
        set({ ...answers, [k]: v || undefined });
      },
    }));
  const allergyOptions = Object.entries(allergens).map(([id, label]) => ({
    id,
    label: label[lang],
    checked: answers.allergens.includes(id),
    toggle: () => {
      if (busy) return;
      dirty.current = true;
      complete("");
      set({
        ...answers,
        allergens: answers.allergens.includes(id)
          ? answers.allergens.filter((x) => x !== id)
          : id === "none"
            ? [id]
            : [...answers.allergens.filter((x) => x !== "none"), id],
      });
    },
  }));
  // Pin both versions at open. A subscription update must never legitimize a stale draft.
  const [base, setBase] = useState({
    revision: initial.revision,
    version: initial.version,
  });
  async function submit(finish: boolean) {
    if (busy) return;
    working(true);
    fail(false);
    try {
      await save({ profileId: person.id, ...base, answers, finish });
      dirty.current = false;
      setBase(
        finish
          ? { revision: base.revision + 1, version: 0 }
          : { revision: base.revision, version: base.version + 1 },
      );
      complete(
        finish ? (am ? "ተቀምጧል" : "Saved") : am ? "ረቂቅ ተቀምጧል" : "Draft saved",
      );
    } catch {
      void report({ event: "syncFailed" }).catch(() => {});
      fail(true);
    } finally {
      working(false);
    }
  }
  const [expanded, toggle] = useState(false);
  const review = fields
    .filter((f) => f.value)
    .map((f) => f.title + " · " + f.items.find((i) => i.id === f.value)?.label);
  const editLabel = expanded
    ? am
      ? "ያልተመለሱ ብቻ"
      : "Show unanswered only"
    : am
      ? "መልሶችን አርትዕ"
      : "Edit previous answers";
  return {
    fields: expanded ? fields : fields.filter((f) => !f.value),
    review,
    editLabel,
    expanded,
    toggle: () => toggle(!expanded),
    allergyOptions,
    busy,
    error,
    done,
    submit,
  };
}
export function useOpalPerson(enabled=true) {
  const report = useMutation(anyApi.serviceMetrics.report);
  const family = useFamily(undefined,enabled);
  const p = family.active;
  const inputs = useQuery(
    anyApi.dashboard.serviceInputs,
    p ? { profileId: p.id } : "skip",
  );
  const scope: Scope | undefined =
    inputs?.opal && p
      ? { profileId: p.id, revision: inputs.revision }
      : undefined;
  return {
    ...family,
    inputs,
    scope,
    checkRepeat: (messages: { role: string; text: string }[], text: string) => {
      if (
        p &&
        messages.some(
          (m) =>
            m.role === "user" &&
            m.text.trim().toLowerCase() === text.trim().toLowerCase(),
        )
      )
        void report({ event: "repeatQuestion" }).catch(() => {});
    },
    sessionKey: (p?.id ?? "general") + "-" + (inputs?.revision ?? "off"),
  };
}
export function useReview(type: "clinical" | "counselling", initial?: string) {
  const family = useFamily(initial);
  const p = family.active;
  const [selection, choose] = useState("");
  const prefix = p?.id + "/" + type + "/";
  const services = availableGuides(type, p?.relationship === "child");
  const service = services.find((k) => selection === prefix + k);
  const guide = service ? guides[service] : undefined;
  const state = useQuery(
    anyApi.guided.load,
    p && service ? { profileId: p.id, service } : "skip",
  ) as
    | {
        revision: number;
        entry?: { updatedAt: number; answers: Record<string, string> };
      }
    | null
    | undefined;
  const save = useMutation(anyApi.guided.save);
  const [busy, working] = useState(false);
  const [error, fail] = useState(false);
  const [editing, edit] = useState("");
  const answers = state?.entry?.answers ?? {};
  const question =
    guide?.questions.find((q) => q.key === editing) ??
    guide?.questions.find((q) => !answers[q.key]);
  const [accepted, set] = useState("");
  const preview = useQuery(
    anyApi.personalization.previewRequest,
    p ? { profileId: p.id, requestType: type, service } : "skip",
  ) as Preview | null | undefined;
  const key = preview ? JSON.stringify([type, preview]) : "";
  const checked = !!key && accepted === key && !busy && !question;
  function reset() {
    set("");
    edit("");
    fail(false);
    choose("");
  }
  async function answer(value?: string) {
    if (!state || !p || !service || busy) return;
    working(true);
    set("");
    fail(false);
    try {
      await save({
        profileId: p.id,
        revision: state.revision,
        service,
        answers: value && question ? { ...answers, [question.key]: value } : {},
      });
      edit("");
    } catch {
      fail(true);
    } finally {
      working(false);
    }
  }
  return {
    ...family,
    services,
    service,
    guide,
    question,
    answers,
    busy,
    error,
    answer,
    state,
    edit: (key: string) => {
      set("");
      edit(key);
    },
    pick: (key: string) => {
      reset();
      choose(prefix + key);
    },
    select: (id: string) => {
      reset();
      family.select(id);
    },
    preview,
    checked,
    approve: (yes: boolean) => set(yes ? key : ""),
    snapshot: checked && preview ? { ...preview, service } : undefined,
  };
}
export function useSnapshot(requestId: string) {
  const [access, set] = useState<{ requestId: string; accessId: string }>();
  const [error, fail] = useState(false);
  const open = useMutation(anyApi.personalization.openSnapshot);
  const result = useQuery(
    anyApi.personalization.readSnapshot,
    access?.requestId === requestId ? { accessId: access.accessId } : "skip",
  ) as { fields: Preview["fields"]; approvedAt: number } | null | undefined;
  return {
    result,
    error,
    read: async () => {
      try {
        fail(false);
        set({ requestId, accessId: await open({ requestId }) });
      } catch {
        fail(true);
      }
    },
  };
}
