import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";
import Header from "@/components/Header";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <MarketingLanguageProvider>
      <div className="client-notes min-h-screen bg-marketing-sage text-marketing-forest">
        <Header />
        <main className="mx-auto max-w-3xl space-y-6 px-5 py-12">
          {children}
        </main>
      </div>
    </MarketingLanguageProvider>
  );
}
