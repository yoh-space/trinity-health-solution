"use client";
import { updateDraft, type ScopedDraft } from "./mealDraft";
import { createContext, useReducer, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { marketingNavigation } from "../marketing/marketingNavigation";
import type { EnergyEstimate } from "@/lib/nutrition/energyEstimate";

export const NutritionContext = createContext<{
  draft: ScopedDraft;
  update: (change: ScopedDraft) => void;
  estimate: { scope: string; value: EnergyEstimate } | null;
  setEstimate: (e: { scope: string; value: EnergyEstimate } | null) => void;
  goal: { scope?: string; value: string };
  setGoal: (g: string, scope?: string) => void;
}>({
  draft: { scope: "", values: {} },
  update: () => {},
  estimate: null,
  setEstimate: () => {},
  goal: { value: "balanced" },
  setGoal: () => {},
});
export function NutritionFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { t } = useMarketingLanguage();
  const links = marketingNavigation(t).find(
    (x) => x.id === "nutrition",
  )!.items!;
  return (
    <>
      {path !== "/nutrition" && (
        <nav
          className="rail row no-print border-b border-marketing-line py-4"
          aria-label={t("Nutrition", "አመጋገብ")}
        >
          <Link className="more" href="/nutrition">
            {t("Nutrition", "አመጋገብ")}
          </Link>{" "}
          / <span>{links.find((link) => link.href === path)?.label}</span>
          <details className="relative ml-auto">
            <summary className="more">{t("All tools", "መሣሪያዎች")} ▾</summary>
            <div className="absolute top-full right-0 z-20 grid w-64 rounded-lg border border-marketing-line bg-marketing-ivory p-3">
              {links.map((link) => (
                <Link
                  className="rounded-lg px-4 py-2 hover:bg-marketing-sage"
                  key={link.href}
                  href={link.href}
                  onClick={(e) =>
                    e.currentTarget.closest("details")?.removeAttribute("open")
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </details>
        </nav>
      )}
      {children}
    </>
  );
}

export function NutritionSession({ children }: { children: React.ReactNode }) {
  const [estimate, setEstimate] = useState<{
    scope: string;
    value: EnergyEstimate;
  } | null>(null);
  const [draft, update] = useReducer(updateDraft, { scope: "", values: {} });
  const [goal, setPreference] = useState<{ value: string; scope?: string }>({
    value: "balanced",
  });
  const setGoal = (value: string, scope?: string) =>
    setPreference({ value, scope });
  return (
    <NutritionContext.Provider
      value={{ draft, update, estimate, setEstimate, goal, setGoal }}
    >
      {children}
    </NutritionContext.Provider>
  );
}
