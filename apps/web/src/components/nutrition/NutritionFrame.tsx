"use client";
import { createContext, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { marketingNavigation } from "../marketing/marketingNavigation";
import type { EnergyEstimate } from "@/lib/nutrition/energyEstimate";

export const NutritionContext = createContext<{
  estimate: EnergyEstimate | null;
  setEstimate: (e: EnergyEstimate | null) => void;
  goal: string;
  setGoal: (g: string) => void;
}>({
  estimate: null,
  setEstimate: () => {},
  goal: "balanced",
  setGoal: () => {},
});
export function NutritionFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { t } = useMarketingLanguage();
  const [estimate, setEstimate] = useState<EnergyEstimate | null>(null);
  const [goal, setGoal] = useState("balanced");
  const links = marketingNavigation(t).find(
    (x) => x.id === "nutrition",
  )!.items!;
  return (
    <NutritionContext.Provider value={{ estimate, setEstimate, goal, setGoal }}>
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
    </NutritionContext.Provider>
  );
}
