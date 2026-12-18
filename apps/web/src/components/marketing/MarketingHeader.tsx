"use client";

import { useState, useEffect } from "react";
import { Globe, Menu, X, PhoneCall } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "./Wordmark";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { ClientProfileMenu } from "@/components/common/ClientProfileMenu";

export function MarketingHeader() {
  const { language, toggleLanguage, t } = useMarketingLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAtHeroTop = isHome && !isScrolled;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navigationItems = [
    { labelEn: "Home", labelAm: "ዋና ገጽ", href: "/" },
    { labelEn: "Get Support", labelAm: "ድጋፍ ያግኙ", href: "/services" },
    { labelEn: "Our Products", labelAm: "ምርቶቻችን", href: "/products" },
    { labelEn: "Learning Hub", labelAm: "የትምህርት ማዕከል", href: "/learn" },
    { labelEn: "Contact", labelAm: "አግኙን", href: "/#contact" },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isHome ? "-mb-[75px]" : ""
      } ${
        isScrolled
          ? "border-b border-marketing-forest/10 bg-marketing-canvas/95 backdrop-blur-xl shadow-sm"
          : isAtHeroTop
            ? "border-b border-marketing-canvas/25 bg-transparent"
            : "border-b border-marketing-forest/[0.06] bg-marketing-canvas/90 backdrop-blur-sm"
      }`}
    >
      <nav
        aria-label="Main navigation"
        className={`mx-auto flex max-w-7xl items-center justify-between px-3 min-[390px]:px-5 transition-all duration-200 sm:px-8 lg:px-12 ${
          isHome ? "h-[74px]" : isScrolled ? "h-[64px]" : "h-[74px]"
        }`}
      >
        <div
          className={
            isAtHeroTop ? "[&_img]:brightness-0 [&_img]:invert" : undefined
          }
        >
          <Wordmark />
        </div>

        {/* Desktop Nav */}
        <div className="hidden items-center gap-6 min-[1160px]:flex xl:gap-8">
          {navigationItems.map((item) => {
            const isActive =
              (item.href === "/" && pathname === "/") ||
              (item.href === "/services" &&
                pathname?.startsWith("/services")) ||
              (item.href === "/products" &&
                pathname?.startsWith("/products")) ||
              (item.href === "/learn" && pathname?.startsWith("/learn")) ||
              (item.href === "/ask-opal" && pathname === "/ask-opal") ||
              (item.href === "/#contact" && pathname === "/#contact");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-semibold transition ${
                  isAtHeroTop
                    ? isActive
                      ? "text-marketing-canvas underline decoration-marketing-canvas decoration-2 underline-offset-8"
                      : "text-marketing-canvas/90 hover:text-marketing-canvas"
                    : isActive
                      ? "text-marketing-primary underline decoration-marketing-primary decoration-2 underline-offset-8"
                      : "text-marketing-muted hover:text-marketing-primary"
                }`}
              >
                {language === "am" ? item.labelAm : item.labelEn}
              </Link>
            );
          })}
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Language Switcher Button */}
          <button
            onClick={toggleLanguage}
            className={`flex items-center gap-1.5 rounded-full border px-2 py-2 text-xs font-semibold shadow-xs transition active:scale-95 ${
              isAtHeroTop
                ? "border-marketing-canvas/35 bg-marketing-canvas/10 text-marketing-canvas backdrop-blur-sm hover:bg-marketing-canvas/20"
                : "border-marketing-line bg-marketing-canvas/80 text-marketing-forest hover:border-marketing-primary hover:bg-marketing-canvas"
            }`}
            title="Switch Language / ቋንቋ ይቀይሩ"
            aria-label={t("Switch to Amharic", "ወደ እንግሊዝኛ ይቀይሩ")}
          >
            <Globe size={15} aria-hidden className="hidden min-[390px]:block" />
            <span lang={language === "am" ? "en" : "am"}>
              {t("አማርኛ", "English")}
            </span>
          </button>

          {/* Client Profile Tab (Signed In: Avatar + Options Modal / Signed Out: Sign In Tab) */}
          <ClientProfileMenu />

          {/* Primary Call to Action: Ask Opal */}
          <Link
            href="/ask-opal"
            className="hidden items-center gap-1.5 rounded-full bg-marketing-primary px-4 py-2 text-xs font-bold text-marketing-canvas shadow-2xs transition hover:bg-marketing-forest active:scale-95 sm:inline-flex"
          >
            <span>{t("Ask Opal", "ኦፓልን ጠይቁ")}</span>
          </Link>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`grid size-10 place-items-center rounded-xl border min-[1160px]:hidden ${
              isAtHeroTop
                ? "border-marketing-canvas/40 bg-marketing-canvas/10 text-marketing-canvas"
                : "border-marketing-line bg-marketing-canvas text-marketing-forest"
            }`}
            aria-expanded={mobileMenuOpen}
            aria-label={t("Toggle navigation menu", "ምናሌ")}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Slide-down Drawer */}
      {mobileMenuOpen && (
        <div className="max-h-[calc(100dvh-75px)] overflow-auto border-b border-marketing-forest/10 bg-marketing-canvas px-5 py-5 shadow-lg min-[1160px]:hidden">
          <div className="flex flex-col gap-2.5">
            {navigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-marketing-forest hover:bg-marketing-sage"
              >
                {language === "am" ? item.labelAm : item.labelEn}
              </Link>
            ))}

            <div className="mt-3 flex flex-col gap-2.5 border-t border-marketing-forest/10 pt-4">
              <Link
                href="/ask-opal"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-full bg-marketing-primary px-4 py-2.5 text-center text-xs font-bold text-marketing-canvas shadow-xs"
              >
                {t("Ask Opal", "ኦፓልን ጠይቁ")}
              </Link>

              <a
                href="tel:+251988720194"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-marketing-line bg-marketing-canvas px-4 py-2.5 text-xs font-bold text-marketing-primary"
              >
                <PhoneCall size={13} />
                <span>+251 98 872 0194</span>
              </a>

              <div className="flex items-center justify-center pt-2 text-xs font-semibold text-marketing-muted">
                <Link
                  href="/portal"
                  onClick={() => setMobileMenuOpen(false)}
                  className="hover:text-marketing-primary"
                >
                  {t(
                    "Client Portal & Consultations →",
                    "የተገልጋዮች ፖርታል እና ቀጠሮዎች →",
                  )}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
