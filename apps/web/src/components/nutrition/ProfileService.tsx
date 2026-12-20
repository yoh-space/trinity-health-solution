"use client";
import { createContext, useContext, type ReactNode } from "react";
import { SignInButton } from "@clerk/nextjs";
import { useQuery, useConvexAuth } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { useFamily } from "../../../../../packages/backend/lib/useCareDashboard";

type Inputs = {
  scope?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  birthDate?: string;
  activity?: string;
  formulaSex?: string;
  menu?: string;
  profile?: { profileId: string; revision: number };
  nutrition?: import("../../../../../packages/backend/lib/useService").Answers;
  pantry?: string[];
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
  const { isAuthenticated, isLoading } = useConvexAuth();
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
    anyApi.cookbook.ownedMenu,
    isAuthenticated && isMeal && menu ? { menu } : "skip",
  );
  if (!person && service === "infant-feeding") return children;
  if (!isLoading && !isAuthenticated)
    return (
      <div className="wrap stack">
        <SignInButton mode="modal">
          <button className="more">
            {t(
              "Sign in with Google or email to continue",
              "ለመቀጠል በGoogle ወይም በኢሜይል ይግቡ",
            )}
          </button>
        </SignInButton>
      </div>
    );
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
  const values: Inputs = useSaved
    ? {
        ...data,
        age,
        profile: { profileId: found.id, revision: data.revision },
      }
    : {};
  if (
    service !== "infant-feeding" &&
    (found?.relationship === "child" ||
      (age !== undefined && (age < 18 || age > 100)))
  )
    return (
      <Link
        className="more"
        href={"/portal/consultations/new?person=" + found?.id}
      >
        {t(
          "Adult estimates are for ages 18–100. Request individual guidance.",
          "የአዋቂዎች ስሌት ለ18–100 ዓመት ብቻ ነው። የግል ምክር ይጠይቁ።",
        )}
      </Link>
    );
  if (isMeal && found?.kind === "dependent")
    return (
      <Link href="/portal/profile">
        {t(
          "Meal plans are currently available on your own adult profile.",
          "የምግብ ዕቅድ ለራስዎ የአዋቂ መገለጫ ብቻ ይገኛል።",
        )}
      </Link>
    );
  if (service === "infant-feeding" && data?.nutrition?.feeding === "review")
    return (
      <Link className="more" href="/portal/consultations/new">
        {t(
          "Prematurity or feeding difficulties need individual review. Contact Trinity.",
          "ለቅድመ ወሊድ ወይም አመጋገብ ችግር ትሪኒቲን ያነጋግሩ።",
        )}
      </Link>
    );
  values.scope = JSON.stringify([
    found?.id ?? person ?? "self",
    data?.revision,
    age,
    !!useSaved,
  ]);
  if (isMeal && menu) {
    if (plan === undefined)
      return <p role="status">{t("Opening plan…", "ዕቅዱን በመክፈት ላይ…")}</p>;
    if (!plan)
      return (
        <Link className="more" href="/nutrition/meal-plans">
          {t(
            "Plan unavailable. Return to meal plans",
            "ዕቅዱ አይገኝም። ወደ ዕቅዶች ይመለሱ",
          )}
        </Link>
      );
    values.menu = plan;
  }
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
        key={JSON.stringify([
          values.scope,
          values.menu,
          !!useSaved,
          date,
          data?.weightKg,
          data?.heightCm,
          data?.activity,
          data?.formulaSex,
          data?.nutrition,
        ])}
        value={values}
      >
        {children}
      </Selected.Provider>
    </>
  );
}
