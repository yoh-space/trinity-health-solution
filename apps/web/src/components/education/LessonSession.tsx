"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useBookmarks } from "../../../../../packages/backend/lib/useBookmarks";
function useList() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All topics");
  return { search, setSearch, category, setCategory };
}
const Session = createContext<ReturnType<typeof useList> | null>(null);
export function LessonSession({ children }: { children: ReactNode }) {
  const value = useList();
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
export function useLessons() {
  const state = useContext(Session);
  const bookmarks = useBookmarks();
  if (!state) throw Error("Missing lesson session");
  return { ...state, ...bookmarks };
}
