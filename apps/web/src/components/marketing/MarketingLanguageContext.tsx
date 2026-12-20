"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { type MarketingLanguage } from "./marketingContent";

interface MarketingLanguageContextType {
  language: MarketingLanguage;
  setLanguage: (lang: MarketingLanguage) => void;
  toggleLanguage: () => void;
  t: (en: string, am: string) => string;
}

const MarketingLanguageContext = createContext<
  MarketingLanguageContextType | undefined
>(undefined);

function readLanguage(): MarketingLanguage {
  try {
    return localStorage.getItem("trinity-marketing-lang") === "am"
      ? "am"
      : "en";
  } catch {
    return "en";
  }
}

function subscribeLanguage(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

export function MarketingLanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  // Match server HTML on hydration, then restore the browser preference.
  const stored = useSyncExternalStore(
    subscribeLanguage,
    readLanguage,
    () => "en" as const,
  );
  const [selected, setLanguageState] = useState<MarketingLanguage>();
  const language = selected ?? stored;
  useEffect(() => {
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = "en";
    };
  }, [language]);

  const setLanguage = (lang: MarketingLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("trinity-marketing-lang", lang);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "am" : "en");
  };

  const t = (en: string, am: string) => (language === "am" ? am : en);

  return (
    <MarketingLanguageContext.Provider
      value={{ language, setLanguage, toggleLanguage, t }}
    >
      {children}
    </MarketingLanguageContext.Provider>
  );
}

export function useMarketingLanguage() {
  const context = useContext(MarketingLanguageContext);
  if (!context) {
    // Fallback for isolated components
    return {
      language: "en" as MarketingLanguage,
      setLanguage: () => {},
      toggleLanguage: () => {},
      t: (en: string, _am: string) => en,
    };
  }
  return context;
}
