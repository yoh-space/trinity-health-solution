import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { AudiencePathways } from "@/components/marketing/AudiencePathways";
import { TrustSafetySection } from "@/components/marketing/TrustSafetySection";
import { ServicesSection } from "@/components/marketing/ServicesSection";
import { LearningTopicsSection } from "@/components/marketing/LearningTopicsSection";
import { OpalLiveTeaser } from "@/components/marketing/OpalLiveTeaser";
import { MobileAppShowcase } from "@/components/marketing/MobileAppShowcase";
import { CommunityCta } from "@/components/marketing/CommunityCta";
import { ContactSection } from "@/components/marketing/ContactSection";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";
import { BackToTopButton } from "@/components/common/BackToTopButton";
import { FloatingOpalChat } from "@/components/chat/FloatingOpalChat";
import { FloatingTelegramButton } from "@/components/common/FloatingTelegramButton";

export default function Home() {
  return (
    <MarketingLanguageProvider>
      <div className="min-h-screen bg-[#fbfaf6] text-[#183b2d]">
        <MarketingHeader />
        <main className="overflow-x-clip">
          <MarketingHero />
          <AudiencePathways />
          <TrustSafetySection />
          <LearningTopicsSection />
          <ServicesSection />
          <ContactSection />
          <OpalLiveTeaser />
          <MobileAppShowcase />
          <CommunityCta />
        </main>
        <MarketingFooter />
        <BackToTopButton />
        <FloatingTelegramButton />
        <FloatingOpalChat />
      </div>
    </MarketingLanguageProvider>
  );
}
