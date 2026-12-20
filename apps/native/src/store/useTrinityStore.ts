import { create } from "zustand";
import type { AuthReturnRoute } from "../constants/authRoutes";

type Language = "am" | "en";

type TrinityState = {
  language: Language;
  pendingLesson: string | null;
  authReturnTo: AuthReturnRoute | null;
  setLanguage: (language: Language) => void;
  queueLesson: (id: string | null) => void;
  setAuthReturnTo: (route: AuthReturnRoute | null) => void;
  clearLocalData: () => void;
};

export const useTrinityStore = create<TrinityState>((set) => ({
  language: "am",
  pendingLesson: null,
  authReturnTo: null,
  setLanguage: (language) => set({ language }),
  queueLesson: (pendingLesson) =>
    set({
      pendingLesson,
      authReturnTo: pendingLesson ? "/(app)/(tabs)/saved" : null,
    }),
  setAuthReturnTo: (authReturnTo) => set({ authReturnTo }),
  clearLocalData: () => set({ language: "am", pendingLesson: null }),
}));
