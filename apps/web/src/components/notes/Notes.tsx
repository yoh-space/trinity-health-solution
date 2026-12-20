"use client";
import { useState } from "react";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { anyApi } from "convex/server";
import { useQuery } from "convex/react";
import CreateNote from "./CreateNote";
import NoteItem, { type Note } from "./NoteItem";
export default function Notes() {
  const { t } = useMarketingLanguage();
  const [search, setSearch] = useState("");
  const notes = useQuery(anyApi.notes.getNotes) as Note[] | undefined;
  const matches = notes?.filter((n) =>
    (n.title + " " + n.content)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">
          {t("My private notes", "የግል ማስታወሻዎቼ")}
        </h1>
        <CreateNote />
      </div>
      <input
        type="search"
        className="client-field"
        aria-label={t("Search notes", "ማስታወሻ ይፈልጉ")}
        placeholder={t("Search titles and notes", "ማስታወሻ ይፈልጉ")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {matches?.length ? (
        <ul className="divide-y divide-marketing-line rounded-2xl bg-marketing-canvas px-5">
          {matches.map((note) => (
            <NoteItem key={note._id} note={note} />
          ))}
        </ul>
      ) : (
        <div className="client-feedback" role="status">
          {!notes ? (
            t("Loading notes…", "በመጫን ላይ…")
          ) : !notes.length ? (
            t(
              "Add your first note to keep a question for your next visit.",
              "ለቀጣዩ ቀጠሮ ጥያቄዎን ይጻፉ።",
            )
          ) : (
            <>
              {t("No matching notes.", "ማስታወሻ አልተገኘም።")}{" "}
              <button className="underline" onClick={() => setSearch("")}>
                {t("Clear search", "ፍለጋውን ያጽዱ")}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
