"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
function useBookmarks() {
  return useState<string[]>([]);
}
const Session = createContext<ReturnType<typeof useBookmarks> | null>(null);
export function LessonSession({ children }: { children: ReactNode }) {
  // ClientAccess remounts this provider on sign-out and account changes.
  const state = useBookmarks();
  return <Session.Provider value={state}>{children}</Session.Provider>;
}
export function useLessons() {
  const state = useContext(Session);
  if (!state) throw Error("Missing lesson session");
  return state;
}
