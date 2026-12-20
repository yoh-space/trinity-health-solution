"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { useFamily } from "../../../../../packages/backend/lib/useCareDashboard";

type Inputs = {
  age?: number;
  heightCm?: number;
  weightKg?: number;
  birthDate?: string;
  activity?: string;
  formulaSex?: string;
  menu?: string;
};
const Selected = createContext<Inputs>({});
export const useInputs = () => useContext(Selected);
export function ProfileService({
  person,
  children,
  service,
  menu,
}: {
  person?: string;
  children: ReactNode;
  service: "calculator" | "meal-plans" | "infant-feeding";
  menu?: string;
}) {
  const { people } = useFamily();
  const { t } = useMarketingLanguage();
  const found = people?.find((p) =>
    person
      ? p.id === person
      : service !== "infant-feeding" && p.kind === "self",
  );
  const data = useQuery(
    anyApi.dashboard.serviceInputs,
    found ? { profileId: found.id } : "skip",
  );
  const isMeal = service === "meal-plans";
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const plan = useQuery(
    anyApi.dashboard.todaysMenu,
    isMeal && menu && found ? { profileId: found.id, date: today } : "skip",
  );
  if (!person && service === "infant-feeding") return children;
  if (!people || (found && data === undefined))
    return <p role="status">{t("Loading profile…", "መገለጫ በመክፈት ላይ…")}</p>;
  const date = data?.birthDate;
  const age = date
    ? Number(today.slice(0, 4)) -
      Number(date.slice(0, 4)) -
      Number(today.slice(5) < date.slice(5))
    : undefined;
  const eligible =
    found &&
    data &&
    (service === "infant-feeding"
      ? data.child
      : !data.child && age !== undefined && age >= 18 && age <= 100);
  const useSaved = eligible && (!isMeal || data.opal);
  const values: Inputs = useSaved ? { ...data, age } : {};
  if (plan && menu === plan.id) values.menu = plan.id;
  return (
    <>
      <div className="rail flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-marketing-sage p-4">
        <span>
          {useSaved
            ? t("Review saved details for ", "የተቀመጠ መረጃ ያረጋግጡ · ") +
              (found.displayName || t("Myself", "እኔ"))
            : t(
                "No profile details applied. Check the person and permissions.",
                "የመገለጫ መረጃ አልተጠቀምንም። ፈቃድ ያረጋግጡ።",
              )}
        </span>
        <Link
          className="font-bold underline"
          href={
            found ? "/portal/profile?person=" + found.id : "/portal/profile"
          }
        >
          {t("My health profile", "የጤና መገለጫዬ")}
        </Link>
      </div>
      <Selected.Provider
        key={found?.id + "-" + data?.revision + "-" + values.menu}
        value={values}
      >
        {children}
      </Selected.Provider>
    </>
  );
}
