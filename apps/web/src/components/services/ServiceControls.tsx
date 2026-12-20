"use client";
import { guides } from "../../../../../packages/backend/lib/guides";
import { useState } from "react";
import Link from "next/link";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { Drawer } from "../desk/Drawer";
import type { Person } from "../../../../../packages/backend/lib/useCareDashboard";
import {
  useAnswers,
  useIntake,
  useSnapshot,
  type Progress,
  type useReview,
} from "../../../../../packages/backend/lib/useService";
const select =
  "mt-1 min-h-11 w-full rounded-xl border border-marketing-line bg-marketing-canvas p-2 text-marketing-forest";
const action =
  "min-h-11 rounded-full bg-marketing-primary px-4 py-2 text-sm font-bold text-marketing-canvas disabled:opacity-60";
export function PersonPicker({
  family,
}: {
  family: { people?: Person[]; active?: Person; select: (id: string) => void };
}) {
  const { t } = useMarketingLanguage();
  return (
    <label className="block max-w-sm text-sm font-bold">
      {t("Care for", "አገልግሎት ለ")}
      <select
        className={select}
        value={family.active?.id ?? ""}
        onChange={(e) => family.select(e.target.value)}
      >
        {family.people?.map((p) => (
          <option key={p.id} value={p.id}>
            {p.displayName || t("Myself", "እኔ")}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Intake({ person }: { person: Person }) {
  const progress = useIntake(person);
  const { t } = useMarketingLanguage();
  const [show, set] = useState(false);
  if (!progress) return null;
  const title = progress.draft
    ? t("Resume nutrition draft", "ረቂቅ ይቀጥሉ")
    : t("Nutrition & allergies", "አመጋገብ እና አለርጂ");
  return (
    <>
      <button type="button" className={action} onClick={() => set(true)}>
        {title}
      </button>
      {show && (
        <Drawer
          title={title}
          closeLabel={t("Close", "ዝጋ")}
          close={() => set(false)}
        >
          <IntakeFields person={person} initial={progress} />
        </Drawer>
      )}
    </>
  );
}
function IntakeFields({
  person,
  initial,
}: {
  person: Person;
  initial: Progress;
}) {
  const { language, t } = useMarketingLanguage();
  const m = useAnswers(person, initial, language === "am");
  return (
    <div className="space-y-4">
      <p>
        {person.displayName || t("Myself", "እኔ")} ·{" "}
        {t(
          "Only saved answers are used. Drafts stay private.",
          "የተቀመጡ መልሶች ብቻ ይጠቀማሉ። ረቂቅ የግል ነው።",
        )}
      </p>
      {m.review.length > 0 && (
        <div className="rounded-xl bg-marketing-sage p-4">
          {!m.expanded && (
            <ul aria-live="polite">
              {m.review.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="min-h-11 font-bold underline"
            aria-expanded={m.expanded}
            onClick={m.toggle}
          >
            {m.editLabel}
          </button>
        </div>
      )}
      {m.fields.map((f) => (
        <label key={f.key} className="block">
          {f.title}
          <select
            className={select}
            value={f.value}
            onChange={(e) => f.choose(e.target.value)}
          >
            <option value="">{t("Not answered", "ያልተመለሰ")}</option>
            {f.items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <fieldset>
        <legend>{t("Food allergies", "የምግብ አለርጂ")}</legend>
        <div className="flex flex-wrap gap-2">
          {m.allergyOptions.map((a) => (
            <button
              key={a.id}
              type="button"
              className="min-h-11 rounded-full border border-marketing-line px-3 aria-pressed:bg-marketing-forest aria-pressed:text-marketing-canvas"
              aria-pressed={a.checked}
              onClick={a.toggle}
            >
              {a.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button
          className={action}
          disabled={m.busy}
          type="button"
          onClick={() => void m.submit(false)}
        >
          {t("Save draft", "ረቂቅ አስቀምጥ")}
        </button>
        <button
          type="button"
          className={action}
          disabled={m.busy}
          onClick={() => void m.submit(true)}
        >
          {t("Save to profile", "መገለጫ ላይ አስቀምጥ")}
        </button>
      </div>
      <p role="status">
        {m.error
          ? t(
              "Reopen to check for changes before saving.",
              "ለውጦችን ለማየት እንደገና ይክፈቱ።",
            )
          : m.done}
      </p>
    </div>
  );
}
export function ShareReview({
  review: r,
}: {
  review: ReturnType<typeof useReview>;
}) {
  const { t } = useMarketingLanguage();
  const i = useMarketingLanguage().language === "am" ? 1 : 0;
  return (
    <section className="space-y-3 rounded-2xl border border-marketing-line p-4">
      <PersonPicker family={r} />
      <label className="block">
        {t("Optional guided questions", "አማራጭ ጥያቄዎች")}
        <select
          className={select}
          disabled={r.busy}
          value={r.service ?? ""}
          onChange={(e) => r.pick(e.target.value)}
        >
          <option value="">
            {t("Continue without extra questions", "ያለ ተጨማሪ ጥያቄ ይቀጥሉ")}
          </option>
          {r.services.map((k) => (
            <option key={k} value={k}>
              {guides[k].name[i]}
            </option>
          ))}
        </select>
      </label>
      {r.guide && r.state && (
        <div className="space-y-3">
          {r.state.entry && (
            <small>
              {t("Last updated", "የመጨረሻ ለውጥ")} ·{" "}
              {new Date(r.state.entry.updatedAt).toLocaleDateString()}
            </small>
          )}
          <p className="text-sm">
            {t(
              "Each choice saves privately. Check that your answers are current before attaching.",
              "ምርጫዎች በግል ይቀመጣሉ። ከማያያዝዎ በፊት ያረጋግጡ።",
            )}
          </p>
          {r.guide.questions.map(
            (q) =>
              r.answers[q.key] && (
                <button
                  key={q.key}
                  type="button"
                  className="block text-left underline"
                  disabled={r.busy}
                  onClick={() => r.edit(q.key)}
                >
                  {q.title[i]} · {q.options[r.answers[q.key]][i]} ·{" "}
                  {t("Edit", "አርትዕ")}
                </button>
              ),
          )}
          {r.question && (
            <fieldset disabled={r.busy}>
              <legend className="font-bold">{r.question.title[i]}</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(r.question.options).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    className="min-h-11 rounded-full border border-marketing-line px-4 hover:bg-marketing-sage"
                    onClick={() => void r.answer(key)}
                  >
                    {label[i]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {r.state.entry && (
            <button
              type="button"
              className="underline"
              disabled={r.busy}
              onClick={() => void r.answer()}
            >
              {t("Clear saved answers", "መልሶችን አጽዳ")}
            </button>
          )}
          {r.error && (
            <p role="alert">
              {t(
                "Could not save. Check the latest answers and try again.",
                "አልተቀመጠም። መልሶችን ያረጋግጡ።",
              )}
            </p>
          )}
        </div>
      )}
      {r.question && r.state ? null : r.preview ? (
        <>
          <p>
            {t(
              "Optional profile summary for the assigned practitioner",
              "ለተመደበው ባለሙያ አማራጭ የመገለጫ ማጠቃለያ",
            )}
          </p>
          <dl>
            {r.preview.fields.map((f) => (
              <div key={f.label} className="flex justify-between gap-4 text-sm">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={r.checked}
              onChange={(e) => r.approve(e.target.checked)}
            />
            {t(
              "Attach this exact summary to this request. It will remain with this submission.",
              "ይህን ማጠቃለያ ከጥያቄው ጋር ያያይዙ። ከጥያቄው ጋር ይቀመጣል።",
            )}
          </label>
        </>
      ) : (
        <Link className="underline" href="/portal/profile">
          {t("Manage optional profile sharing", "የመገለጫ ማጋራትን ያስተዳድሩ")}
        </Link>
      )}
    </section>
  );
}
export function Snapshot({ id }: { id: string }) {
  const { result, error, read } = useSnapshot(id);
  return (
    <div className="my-4">
      {result ? (
        <>
          <strong>
            Client-approved summary ·{" "}
            {new Date(result.approvedAt).toLocaleDateString()}
          </strong>
          <dl className="desk-facts">
            {result.fields.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : result === null || error ? (
        <p>No summary available.</p>
      ) : (
        <button type="button" className={action} onClick={() => void read()}>
          Open approved summary
        </button>
      )}
    </div>
  );
}
