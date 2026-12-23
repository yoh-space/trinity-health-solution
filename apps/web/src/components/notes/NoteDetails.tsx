"use client";
import { useState } from "react";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { anyApi } from "convex/server";
import { useQuery } from "convex/react";
import Link from "next/link";
import type { Note } from "./NoteItem";
export default function NoteDetails({ noteId }: { noteId: string }) {
  const { t } = useMarketingLanguage();
  const [summary, show] = useState(false);
  const note = useQuery(anyApi.notes.getNote, { id: noteId }) as
    | Note
    | null
    | undefined;
  return (
    <>
      <Link className="underline" href="/notes">
        {t("All notes", "ሁሉም ማስታወሻዎች")}
      </Link>
      {!note ? (
        <p role="status" className="client-feedback">
          {note === undefined
            ? t("Loading…", "በመጫን ላይ…")
            : t("This note is unavailable.", "ማስታወሻው አይገኝም።")}
        </p>
      ) : (
        <article className="space-y-5 break-words rounded-2xl bg-marketing-canvas p-6">
          <h1 className="text-3xl font-bold">{note.title}</h1>
          {note.summary ? (
            <button
              className="client-action secondary"
              onClick={() => show(!summary)}
            >
              {summary
                ? t("Show original", "ዋናውን አሳይ")
                : t("Show summary", "ማጠቃለያ አሳይ")}
            </button>
          ) : (
            <p className="text-marketing-muted">
              {t("No summary available", "ማጠቃለያ አይገኝም")}
            </p>
          )}
          <p className="whitespace-pre-wrap leading-relaxed">
            {summary && note.summary ? note.summary : note.content}
          </p>
        </article>
      )}
    </>
  );
}
