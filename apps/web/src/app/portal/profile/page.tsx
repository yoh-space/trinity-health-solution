"use client";
import { Intake } from "@/components/services/ServiceControls";
import Link from "next/link";
import { useState, use } from "react";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  ArrowRight,
  Ruler,
  UserRound,
  ShieldCheck,
  CalendarDays,
  Utensils,
  Plus,
  Check,
} from "lucide-react";
import { Drawer } from "@/components/desk/Drawer";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";
import {
  useFamily,
  useCareDashboard,
  labels,
  type Person,
} from "../../../../../../packages/backend/lib/useCareDashboard";
const card =
  "rounded-3xl border border-marketing-line bg-marketing-canvas p-5 sm:p-7";
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-marketing-primary px-5 py-3 text-sm font-bold text-marketing-canvas transition hover:bg-marketing-forest disabled:opacity-50";
const field =
  "mt-2 block w-full rounded-xl border border-marketing-line bg-marketing-canvas p-3 text-base font-normal focus:outline-marketing-primary";
export default function Health({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const initial = use(searchParams);
  const { t, language, toggleLanguage } = useMarketingLanguage();
  const { people, active, select } = useFamily(initial.person);
  const l = labels(t);
  if (!people || !active) return <p role="status">{l.loading}</p>;
  return (
    <section className="space-y-5 text-marketing-forest" lang={language}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
          {l.details}
        </h1>
        <button
          className="min-h-11 rounded-full border border-marketing-line px-4 font-bold"
          onClick={toggleLanguage}
        >
          {t("አማርኛ", "English")}
        </button>
      </div>
      <div
        role="group"
        aria-label={l.familyTitle}
        className="flex flex-wrap gap-2"
      >
        {people.map((p) => (
          <button
            key={p.id}
            aria-pressed={active.id === p.id}
            className="flex min-h-11 max-w-full items-center gap-2 rounded-full border border-marketing-line px-4 text-sm font-bold aria-pressed:bg-marketing-primary aria-pressed:text-marketing-canvas"
            onClick={() => {
              select(p.id);
              window.history.replaceState(null, "", "?person=" + p.id);
            }}
          >
            {active.id === p.id && <Check size={16} />}
            <span className="truncate">{p.displayName || l.me}</span>
          </button>
        ))}
      </div>
      <PersonView key={active.id} person={active} select={select} />
    </section>
  );
}
function PersonView({
  person,
  select,
}: {
  person: Person;
  select: (id: string) => void;
}) {
  const { t, language } = useMarketingLanguage();
  const {
    profile: p,
    history,
    consents,
    panel,
    draft,
    setDraft,
    open,
    save,
    busy,
    error,
    adult,
    age,
    labels: l,
    help,
  } = useCareDashboard(person, select, t, language);
  const [now] = useState(() => Date.now());
  const self = person.kind === "self";
  const visit = useQuery(
    anyApi.appointments.listMyClientAppointments,
    self ? { now } : "skip",
  )?.[0];
  const date = new Date(now);
  const menu = useQuery(
    anyApi.dashboard.todaysMenu,
    self
      ? {
          profileId: person.id,
          date: new Date(now - date.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10),
        }
      : "skip",
  );
  const format = (n: number) =>
    new Date(n).toLocaleDateString(language === "am" ? "am-ET" : "en-GB", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if (!p || !history || !consents) return <p role="status">{l.loading}</p>;
  const last = history[0];
  const next = p.next;
  const service =
    person.relationship === "child" ? "infant-feeding" : "calculator";
  const href = "/nutrition/" + service + "?person=" + person.id;
  const request =
    "/portal/consultations/new?topic=meal-planning&person=" + person.id;
  const input = (
    key:
      | "displayName"
      | "birthDate"
      | "height"
      | "weight"
      | "goals"
      | "eatingPatterns",
    title: string,
    type = "text",
  ) => (
    <label className="block text-sm font-semibold">
      {title}
      <input
        className={field}
        type={type}
        step={type === "number" ? "any" : undefined}
        required={
          key !== "goals" &&
          key !== "eatingPatterns" &&
          (key !== "birthDate" ||
            (draft.relationship === "child" && panel === "family") ||
            (!!p.birthDate && panel === "details"))
        }
        value={draft[key]}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      />
    </label>
  );
  return (
    <>
      <div className="grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-5">
          <article className="relative isolate overflow-hidden rounded-3xl bg-marketing-forest p-6 text-marketing-ivory sm:p-9">
            <div
              aria-hidden
              className="absolute -top-32 -right-36 -z-10 size-96 rounded-full border-40 border-marketing-sage/5 outline-1 outline-offset-24 outline-marketing-wheat/15"
            />
            <div className="text-xs font-semibold tracking-widest text-marketing-wheat uppercase">
              {self
                ? l.me
                : person.relationship === "child"
                  ? t("Child · Guardian confirmed", "ልጅ · አሳዳጊ ተረጋግጧል")
                  : t("Adult · Permission confirmed", "አዋቂ · ፈቃድ ተረጋግጧል")}
            </div>
            <h2 className="mt-3 font-serif text-4xl wrap-anywhere">
              {p.displayName || l.me}
            </h2>
            <p className="mt-2 text-sm">
              {l.updated} · {format(p.updatedAt)}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-marketing-line/25 pt-5">
              <span>{l.next}</span>
              {next === "feeding" || next === "nutrition" ? (
                <Link
                  className="flex items-center gap-2 font-bold text-marketing-wheat"
                  href={href}
                >
                  {l[next]} <ArrowRight size={18} />
                </Link>
              ) : (
                <button
                  className="flex min-h-11 items-center gap-2 text-left font-bold text-marketing-wheat"
                  onClick={() => open(next)}
                >
                  {l[next]} <ArrowRight size={18} />
                </button>
              )}
            </div>
          </article>
          <div className={card}>
            {(["details", "measurements", "privacy"] as const).map((key, i) => {
              const Icon = [UserRound, Ruler, ShieldCheck][i];
              const summary = [
                [
                  age !== undefined ? t(age + " years", age + " ዓመት") : "",
                  ...p.goals,
                ]
                  .filter(Boolean)
                  .join(" · "),
                last && last.heightCm + " cm · " + last.weightKg + " kg",
                consents.filter((c) => c.history[0]?.granted).length +
                  " / 3 " +
                  t("allowed", "ተፈቅዷል"),
              ][i];
              return (
                <button
                  key={key}
                  className="group flex w-full items-center gap-3 border-b border-marketing-line py-5 text-left first:pt-0 last:border-0 last:pb-0"
                  onClick={() => open(key)}
                >
                  <span className="rounded-full bg-marketing-sage p-3">
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 grow">
                    <strong>{l[key]}</strong>
                    <span className="mt-1 block truncate text-sm text-marketing-muted">
                      {summary || l.noData}
                    </span>
                  </span>
                  <ArrowRight
                    className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                    size={18}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-5">
          <button
            className={
              card +
              " flex w-full items-center justify-between gap-2 text-left font-bold hover:bg-marketing-sage"
            }
            onClick={() => open("family")}
          >
            {l.family}
            <Plus size={20} />
          </button>
          {self && (
            <>
              <Link
                href="/portal?tab=appointments"
                className={card + " block hover:bg-marketing-ivory"}
              >
                <CalendarDays className="mb-4" />
                <strong>{t("Upcoming appointment", "ቀጣይ ቀጠሮ")}</strong>
                <p className="mt-2 text-marketing-muted">
                  {visit === undefined
                    ? l.noData
                    : format(visit.scheduledAt) +
                      " · " +
                      new Date(visit.scheduledAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                </p>
              </Link>
              <Link
                className={card + " block hover:bg-marketing-ivory"}
                href={
                  "/nutrition/meal-plans?person=" +
                  person.id +
                  (menu ? "&menu=" + menu.id : "")
                }
              >
                <Utensils className="mb-4" />
                <strong>{t("Today’s plan", "የዛሬ ዕቅድ")}</strong>
                <p className="mt-2 text-marketing-muted">
                  {menu
                    ? menu.count + " " + t("meals", "ምግቦች")
                    : t("Plan your meals", "የምግብ ዕቅድ ያዘጋጁ")}
                </p>
              </Link>
            </>
          )}
          {p.storage &&
            (adult || person.relationship === "child") &&
            next !== "feeding" &&
            next !== "nutrition" && (
              <Link className={button} href={href}>
                {person.relationship === "child" ? l.feeding : l.nutrition}
                <ArrowRight size={16} />
              </Link>
            )}
          <div className="space-y-4 rounded-3xl bg-marketing-sage p-6">
            <p>
              {t(
                "For growth, complex conditions or a correction you need help with, talk to our care team.",
                "ለእድገት፣ ለውስብስብ ሁኔታ ወይም ለመረጃ ማስተካከያ ቡድናችንን ያነጋግሩ።",
              )}
            </p>
            <Link
              href={request}
              className="inline-flex items-center gap-2 font-bold underline underline-offset-4"
            >
              {l.request} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
      <Intake person={person} />
      {panel && (
        <Drawer
          title={l[panel]}
          close={() => {
            if (!busy) open();
          }}
          closeLabel={l.close}
        >
          <form
            className="space-y-5 text-marketing-forest"
            onSubmit={async (e) => {
              e.preventDefault();
              if (panel === "privacy") return;
              await save();
            }}
          >
            {panel !== "family" && <strong>{p.displayName || l.me}</strong>}
            {panel === "privacy" ? (
              consents.map(({ purpose, history: events }) => {
                const on = events[0]?.granted;
                return (
                  <section
                    className="space-y-3 border-b border-marketing-line pb-5"
                    key={purpose}
                  >
                    <h3 className="font-bold">
                      {l[purpose]} · {on ? l.on : l.off}
                    </h3>
                    <p className="text-sm">{help[purpose]}</p>
                    <button
                      className={button}
                      type="button"
                      disabled={
                        busy || (!p.storage && purpose !== "storage" && !on)
                      }
                      onClick={() => void save({ purpose, granted: !on })}
                    >
                      {on ? l.revoke : l.grant}
                    </button>
                    {events.length > 0 && (
                      <details>
                        <summary className="cursor-pointer text-sm">
                          {l.history}
                        </summary>
                        {events.map((e, i) => (
                          <p key={i} className="text-sm">
                            {format(e.recordedAt)} · {e.granted ? l.on : l.off}{" "}
                            · {e.version}
                          </p>
                        ))}
                      </details>
                    )}
                  </section>
                );
              })
            ) : panel !== "family" && !p.storage ? (
              <>
                <p>{l.blocked}</p>
                <button
                  className={button}
                  type="button"
                  onClick={() => open("privacy")}
                >
                  {l.privacy}
                </button>
              </>
            ) : (
              <>
                {panel === "measurements" ? (
                  <>
                    <p>{l.adultOnly}</p>
                    {adult && (
                      <>
                        {input("height", l.height, "number")}
                        {input("weight", l.weight, "number")}
                        <p className="text-sm">100–250 cm · 25–300 kg</p>
                      </>
                    )}
                    {!p.birthDate && (
                      <button
                        type="button"
                        className={button}
                        onClick={() => open("details")}
                      >
                        {l.details}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {input("displayName", l.name)}
                    {panel === "family" && (
                      <label className="block">
                        {t("Relationship", "ዝምድና")}
                        <select
                          className={field}
                          value={draft.relationship}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              relationship: e.target.value,
                              confirmed: false,
                            })
                          }
                        >
                          <option value="child">{l.child}</option>
                          <option value="adultDependent">
                            {l.adultDependent}
                          </option>
                        </select>
                      </label>
                    )}
                    {input("birthDate", l.birth, "date")}
                    {panel === "family" ? (
                      <label className="flex items-start gap-3">
                        <input
                          className="mt-1 size-5 shrink-0"
                          type="checkbox"
                          required
                          checked={draft.confirmed}
                          onChange={(e) =>
                            setDraft({ ...draft, confirmed: e.target.checked })
                          }
                        />
                        {l.authority}
                      </label>
                    ) : (
                      <>
                        {input("goals", l.goals)}
                        {input("eatingPatterns", l.eating)}
                        <label className="block">
                          {l.language}
                          <select
                            className={field}
                            value={draft.language}
                            onChange={(e) =>
                              setDraft({ ...draft, language: e.target.value })
                            }
                          >
                            <option value="en">English</option>
                            <option value="am">አማርኛ</option>
                          </select>
                        </label>
                      </>
                    )}
                  </>
                )}
                {(panel !== "measurements" || adult) && (
                  <button className={button} disabled={busy} type="submit">
                    {l.save}
                  </button>
                )}
              </>
            )}
            {error && (
              <p role="alert" className="text-marketing-alert">
                {error}
              </p>
            )}
            {panel === "measurements" && (
              <section className="space-y-3">
                <h3 className="font-bold">{l.history}</h3>
                {!last && l.noData}
                {history.map((h) => (
                  <div
                    className="border-t border-marketing-line pt-3"
                    key={h.id}
                  >
                    <strong>
                      {h.heightCm} cm · {h.weightKg} kg
                    </strong>
                    <p className="text-sm">
                      {format(h.recordedAt)} ·{" "}
                      {h.source === "client"
                        ? l.details
                        : t("Onboarding", "ምዝገባ")}
                    </p>
                    <p className="text-sm">{l.review}</p>
                  </div>
                ))}
              </section>
            )}
          </form>
        </Drawer>
      )}
    </>
  );
}
