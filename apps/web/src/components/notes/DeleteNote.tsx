"use client";
import { useState } from "react";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { ClientDialog } from "../common/ClientDialog";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import type { Note } from "./NoteItem";
export default function DeleteNote({ note }: { note: Note }) {
  const { t } = useMarketingLanguage();
  const [open, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const remove = useMutation(anyApi.notes.deleteNote);
  const label = t("Delete note", "ማስታወሻ አጥፋ");
  async function confirm() {
    if (busy) return;
    setBusy(true);
    fail(false);
    try {
      await remove({ noteId: note._id });
      show(false);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        aria-label={label + " " + note.title}
        className="min-h-11 text-marketing-alert underline"
        onClick={() => show(true)}
      >
        {t("Delete", "አጥፋ")}
      </button>
      {open && (
        <ClientDialog label={label} busy={busy} onClose={() => show(false)}>
          <div className="space-y-4 p-6">
            <h2 className="break-words text-xl font-bold">
              {label} “{note.title}”?
            </h2>
            <p>
              {t(
                "This permanently removes the note and its summary.",
                "ማስታወሻውና ማጠቃለያው ለዘለቄታው ይጠፋሉ።",
              )}
            </p>
            {error && (
              <p role="alert" className="client-feedback">
                {t("Couldn’t delete. Try again.", "አልጠፋም። እንደገና ይሞክሩ።")}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <button
                disabled={busy}
                className="client-action secondary"
                onClick={() => show(false)}
              >
                {t("Cancel", "ይቅር")}
              </button>
              <button
                disabled={busy}
                className="client-action danger"
                onClick={confirm}
              >
                {busy ? t("Deleting…", "በማጥፋት ላይ…") : label}
              </button>
            </div>
          </div>
        </ClientDialog>
      )}
    </>
  );
}
