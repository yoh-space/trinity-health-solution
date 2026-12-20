"use client";
import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useOpalPerson } from "../../../../../packages/backend/lib/useService";
import type { OpalSource, OpalStructuredAnswer } from "@/lib/opalChat";
type Message = {
  id?: string;
  timestamp?: string;
  role: "user" | "opal";
  text: string;
  documents?: string[];
  sources?: OpalSource[];
  redFlag?: "none" | "clinical" | "urgent";
  structured?: OpalStructuredAnswer;
};
// Each scope owns its listeners. Late replies can only update their original scope.
function conversation() {
  let state = {
    origin: "",
    draft: "",
    messages: [] as Message[],
    busy: false,
    error: "",
    consent: false,
  };
  const listeners = new Set<() => void>();
  function setter<K extends keyof typeof state>(key: K) {
    return (next: SetStateAction<(typeof state)[K]>) => {
      state = {
        ...state,
        [key]: typeof next === "function" ? next(state[key]) : next,
      };
      listeners.forEach((fn) => fn());
    };
  }
  return {
    read: () => state,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    setOrigin: setter("origin"),
    setDraft: setter("draft"),
    setMessages: setter("messages"),
    setIsSending: setter("busy"),
    setError: setter("error"),
    setConsent: setter("consent"),
  };
}
const Context = createContext<{
  family: ReturnType<typeof useOpalPerson>;
  store: ReturnType<typeof conversation>;
} | null>(null);
export function OpalSession({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const verified = useQuery(
    anyApi.onboarding.canUseCare,
    isAuthenticated ? {} : "skip",
  );
  const family = useOpalPerson(verified === true);
  const store = useMemo(
    () => ({ ...conversation(), scope: family.sessionKey }),
    [family.sessionKey],
  );
  return (
    <Context.Provider value={{ family, store }}>{children}</Context.Provider>
  );
}
export function useConversation() {
  const session = useContext(Context);
  if (!session) throw Error("Missing Opal session");
  const { store, family } = session;
  const state = useSyncExternalStore(store.subscribe, store.read, store.read);
  return { ...state, ...store, family };
}
