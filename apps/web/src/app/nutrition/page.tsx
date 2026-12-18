import type { Metadata } from "next";
import { BackToTopButton } from "@/components/common/BackToTopButton";
import { FloatingOpalChat } from "@/components/chat/FloatingOpalChat";
import { FloatingTelegramButton } from "@/components/common/FloatingTelegramButton";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";
import { NutritionHub } from "@/components/nutrition/NutritionHub";

export const metadata: Metadata = {
  title: "Nutrition Plans | Trinity Health Solution",
  description: "Reviewed infant feeding guidance and structured nutrition planning for families in English and Amharic.",
  alternates: {
    canonical: "/nutrition",
    languages: { "en-US": "/nutrition", "am-ET": "/nutrition", "x-default": "/nutrition" },
  },
};

export default function NutritionPage() {
  return (
    <MarketingLanguageProvider>
      <div className="min-h-screen bg-[#fbfaf6] text-[#183b2d]">
        <MarketingHeader />
        <main><NutritionHub /></main>
        <MarketingFooter />
        <BackToTopButton />
        <FloatingTelegramButton />
        <FloatingOpalChat />
      </div>
    </MarketingLanguageProvider>
  );
}
