import styles from "./landing.module.css";
import { display, ethiopic } from "@/components/marketing/marketingFonts";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { AudiencePathways } from "@/components/marketing/AudiencePathways";
import { ServicesSection } from "@/components/marketing/ServicesSection";
import { LearningTopicsSection } from "@/components/marketing/LearningTopicsSection";
import { MobileAppShowcase } from "@/components/marketing/MobileAppShowcase";
import { ContactSection } from "@/components/marketing/ContactSection";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";
import { BackToTopButton } from "@/components/common/BackToTopButton";
import { FloatingOpalChat } from "@/components/chat/FloatingOpalChat";
import { FloatingTelegramButton } from "@/components/common/FloatingTelegramButton";

export default function Home() {
  return (
    <MarketingLanguageProvider>
      <div
        className={`${styles.landing} ${display.variable} ${ethiopic.variable} min-h-screen bg-marketing-canvas text-marketing-forest`}
      >
        <MarketingHeader />
        <main className="overflow-x-clip">
          <MarketingHero />
          <AudiencePathways />
          <LearningTopicsSection />
          <ServicesSection />
          <ContactSection />
          <MobileAppShowcase />
        </main>
        <MarketingFooter />
        <BackToTopButton />
        <FloatingTelegramButton />
        <FloatingOpalChat />
      </div>
    </MarketingLanguageProvider>
  );
}
