import { create } from "zustand";
import type { AuthReturnRoute } from "../constants/authRoutes";
import {
  DEFAULT_LANGUAGE,
  readLanguagePreference,
  writeLanguagePreference,
  type Language,
} from "../lib/languagePreference";

type TrinityState = {
  language: Language;
  pendingLesson: string | null;
  authReturnTo: AuthReturnRoute | null;
  setLanguage: (language: Language) => void;
  hydrateLanguage: () => Promise<void>;
  queueLesson: (id: string | null) => void;
  setAuthReturnTo: (route: AuthReturnRoute | null) => void;
  clearLocalData: () => void;
};

export const useTrinityStore = create<TrinityState>((set) => ({
  language: DEFAULT_LANGUAGE,
  pendingLesson: null,
  authReturnTo: null,
  setLanguage: (language) => {
    set({ language });
    void writeLanguagePreference(language);
  },
  hydrateLanguage: async () => {
    set({ language: await readLanguagePreference() });
  },
  queueLesson: (pendingLesson) =>
    set({
      pendingLesson,
      authReturnTo: pendingLesson ? "/(app)/(tabs)/saved" : null,
    }),
  setAuthReturnTo: (authReturnTo) => set({ authReturnTo }),
  clearLocalData: () => {
    set({ language: DEFAULT_LANGUAGE, pendingLesson: null });
    void writeLanguagePreference(DEFAULT_LANGUAGE);
  },
}));
