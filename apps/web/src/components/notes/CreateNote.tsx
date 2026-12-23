"use client";
import { useState } from "react";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";
import { anyApi } from "convex/server";
import { useQuery } from "convex/react";
import { ClientDialog } from "../common/ClientDialog";
import { useMutation } from "convex/react";
export default function CreateNote() {
  const { t } = useMarketingLanguage();
  const [open, show] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, choose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const create = useMutation(anyApi.notes.createNote);
  const enabled = useQuery(anyApi.openai.openaiKeySet) === true;
  const label = t("New note", "አዲስ ማስታወሻ");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !title.trim() || !content.trim()) return;
    setBusy(true);
    fail(false);
    try {
      await create({
        title: title.trim(),
        content,
        isSummary: enabled && summary,
      });
      show(false);
      setTitle("");
      setContent("");
      choose(false);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="client-action" onClick={() => show(true)}>
        {title || content ? t("Resume draft", "መጻፍ ይቀጥሉ") : label}
      </button>
      {open && (
        <ClientDialog label={label} busy={busy} onClose={() => show(false)}>
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="grid gap-5 p-6">
              <h2 className="text-xl font-bold">{label}</h2>
              <label>
                {t("Title", "ርዕስ")}
                <input
                  required
                  className="client-field"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                {t("Note", "ማስታወሻ")}
                <textarea
                  required
                  rows={5}
                  className="client-field"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </label>
              {enabled ? (
                <label>
                  <input
                    type="checkbox"
                    checked={summary}
                    onChange={(e) => choose(e.target.checked)}
                  />{" "}
                  {t(
                    "Send this note to OpenAI for a summary",
                    "ማጠቃለያ ለማግኘት ወደ OpenAI ይላኩ",
                  )}
                </label>
              ) : (
                <p className="text-marketing-muted">
                  {t(
                    "Summaries are unavailable. You can still save your note.",
                    "ማጠቃለያ አይገኝም። ማስታወሻዎን ማስቀመጥ ይችላሉ።",
                  )}
                </p>
              )}
              {error && (
                <p className="client-feedback" role="alert">
                  {t(
                    "Couldn’t save. Your draft is here. Try again.",
                    "አልተቀመጠም። እንደገና ይሞክሩ።",
                  )}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  className="client-action secondary"
                  onClick={() => show(false)}
                >
                  {t("Close", "ዝጋ")}
                </button>
                <button
                  className="client-action"
                  disabled={!title.trim() || !content.trim()}
                >
                  {busy ? t("Saving…", "በማስቀመጥ ላይ…") : t("Save note", "አስቀምጥ")}
                </button>
              </div>
            </fieldset>
          </form>
        </ClientDialog>
      )}
    </>
  );
}
