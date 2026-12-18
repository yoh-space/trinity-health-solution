import type { Metadata } from "next";
import { BackToTopButton } from "@/components/common/BackToTopButton";
import { FloatingOpalChat } from "@/components/chat/FloatingOpalChat";
import { FloatingTelegramButton } from "@/components/common/FloatingTelegramButton";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";
import { MealPlanBuilder } from "@/components/nutrition/MealPlanBuilder";

export const metadata: Metadata = {
  title: "Build a Meal Plan | Trinity Health Solution",
  description: "Create a meal plan from reviewed recipes with audience, goal, and allergen filters.",
  alternates: {
    canonical: "/nutrition/meal-plans",
    languages: { "en-US": "/nutrition/meal-plans", "am-ET": "/nutrition/meal-plans", "x-default": "/nutrition/meal-plans" },
  },
};

export default function MealPlansPage() {
  return (
    <MarketingLanguageProvider>
      <div className="min-h-screen bg-[#fbfaf6] text-[#183b2d]">
        <MarketingHeader />
        <main><MealPlanBuilder /></main>
        <MarketingFooter />
        <BackToTopButton />
        <FloatingTelegramButton />
        <FloatingOpalChat />
      </div>
    </MarketingLanguageProvider>
  );
}
