import * as SecureStore from "expo-secure-store";

export type Language = "am" | "en";

export const LANGUAGE_STORAGE_KEY = "trinity-language";
export const DEFAULT_LANGUAGE: Language = "am";

export function parseLanguagePreference(
  value: string | null | undefined,
): Language {
  return value === "en" || value === "am" ? value : DEFAULT_LANGUAGE;
}

function webStorage(): Storage | null {
  return typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined"
    ? window.localStorage
    : null;
}

export async function readLanguagePreference(): Promise<Language> {
  try {
    const web = webStorage();
    if (web) return parseLanguagePreference(web.getItem(LANGUAGE_STORAGE_KEY));
    return parseLanguagePreference(
      await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY),
    );
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export async function writeLanguagePreference(
  language: Language,
): Promise<void> {
  try {
    const web = webStorage();
    if (web) {
      web.setItem(LANGUAGE_STORAGE_KEY, language);
      return;
    }
    await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Language still applies for this session if storage is unavailable.
  }
}
