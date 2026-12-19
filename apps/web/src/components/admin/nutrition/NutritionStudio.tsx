"use client";

import { useMemo, useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  parseFoodCompositionCsv,
  validateFoodImportBatch,
  type FoodImportRow,
} from "@trinity/nutrition";

type EntryStatus = "draft" | "approved" | "archived";

type NutritionSource = {
  _id: string;
  name: string;
  version: string;
  jurisdiction: string;
  sourceUrl?: string;
  status: EntryStatus;
  reviewedBy?: string;
  reviewedAt?: number;
};

type FoodEntry = {
  _id: string;
  sourceId: string;
  canonicalName: string;
  nameAm: string;
  foodGroup: string;
  basis: string;
  energyKcal: number;
  proteinG: number;
  allergens: string[];
  status: EntryStatus;
  reviewedBy?: string;
  reviewedAt?: number;
};

type ImportReportRow = {
  index: number;
  canonicalName: string;
  result: string;
  errors: string[];
  warnings: string[];
};

type ImportReport = {
  inserted: number;
  updated: number;
  unchanged: number;
  rejected: number;
  rows: ImportReportRow[];
};

const inputClass =
  "mt-1 w-full rounded-xl border border-[#d2e0d3] bg-[#fbfdfb] px-3 py-2 text-sm text-[#183b2d]";
const buttonClass =
  "rounded-full bg-[#1c573e] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#154631] disabled:opacity-50";
const ghostButtonClass =
  "rounded-full border border-[#cfe0d2] px-3 py-1.5 text-xs font-semibold text-[#31543a] transition hover:bg-[#edf4ec] disabled:opacity-50";

export function NutritionStudio() {
  const [section, setSection] = useState("Entries");
  const sources = useQuery(
    anyApi.nutritionImport.listNutritionSourcesForAdmin,
    {},
  ) as NutritionSource[] | undefined;
  const upsertSource = useMutation(
    anyApi.nutritionImport.upsertNutritionSource,
  );
  const setSourceStatus = useMutation(
    anyApi.nutritionImport.setNutritionSourceStatus,
  );
  const importBatch = useMutation(
    anyApi.nutritionImport.importFoodCompositionBatch,
  );
  const setEntryStatus = useMutation(anyApi.nutritionImport.setFoodEntryStatus);
  const setEntryStatusBatch = useMutation(
    anyApi.nutritionImport.setFoodEntryStatusBatch,
  );

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [sourceForm, setSourceForm] = useState({
    name: "",
    version: "",
    jurisdiction: "",
    sourceUrl: "",
    notes: "",
  });
  const [selectedSourceId, setSelectedSourceId] = useState("");

  const [csvName, setCsvName] = useState("");
  const [csvEntries, setCsvEntries] = useState<
    Array<{ line: number; row: FoodImportRow }>
  >([]);
  const [csvErrors, setCsvErrors] = useState<
    Array<{ line: number; message: string }>
  >([]);
  const [report, setReport] = useState<ImportReport | null>(null);

  const [statusFilter, setStatusFilter] = useState<EntryStatus | "all">(
    "draft",
  );
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const entryArgs: Record<string, string> = {};
  if (statusFilter !== "all") entryArgs.status = statusFilter;
  if (selectedSourceId) entryArgs.sourceId = selectedSourceId;
  const entriesPage = usePaginatedQuery(
    anyApi.nutritionImport.listFoodEntriesForAdmin,
    entryArgs,
    { initialNumItems: 50 },
  );
  const entries = (entriesPage.results ?? []) as FoodEntry[];
  const visibleEntries = entries.filter((entry) =>
    `${entry.canonicalName} ${entry.nameAm} ${entry.foodGroup}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  const preview = useMemo(
    () => validateFoodImportBatch(csvEntries.map((entry) => entry.row)),
    [csvEntries],
  );

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setError("");
    try {
      setFeedback(await action());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSource() {
    await run(async () => {
      const result = await upsertSource({
        name: sourceForm.name,
        version: sourceForm.version,
        jurisdiction: sourceForm.jurisdiction,
        sourceUrl: sourceForm.sourceUrl || undefined,
        notes: sourceForm.notes || undefined,
      });
      setSelectedSourceId(result.sourceId);
      return result.created
        ? "Source created as draft. Import rows, review, then approve explicitly."
        : "That source already exists; selected it instead of duplicating.";
    });
  }

  async function handleFile(file: File) {
    const text = await file.text();
    const parsed = parseFoodCompositionCsv(text);
    setCsvName(file.name);
    setCsvEntries(parsed.entries);
    setCsvErrors(parsed.errors);
    setReport(null);
    setFeedback("");
    setError(
      parsed.errors.length > 0
        ? `${parsed.errors.length} parse error(s) — fix the file; preview shows what parsed.`
        : "",
    );
  }

  async function handleImport() {
    if (!selectedSourceId) {
      setError("Choose a source before importing.");
      return;
    }
    const validRows = preview.results
      .filter((result) => result.ok)
      .map((result) => csvEntries[result.index].row);
    if (validRows.length === 0) {
      setError("No valid rows to import. Fix the preview errors first.");
      return;
    }
    await run(async () => {
      const aggregate: ImportReport = {
        inserted: 0,
        updated: 0,
        unchanged: 0,
        rejected: 0,
        rows: [],
      };
      for (let start = 0; start < validRows.length; start += 200) {
        const chunk = validRows.slice(start, start + 200);
        const chunkReport = (await importBatch({
          sourceId: selectedSourceId,
          rows: chunk,
        })) as ImportReport;
        aggregate.inserted += chunkReport.inserted;
        aggregate.updated += chunkReport.updated;
        aggregate.unchanged += chunkReport.unchanged;
        aggregate.rejected += chunkReport.rejected;
        aggregate.rows.push(...chunkReport.rows);
      }
      setReport(aggregate);
      return `Import finished as draft: ${aggregate.inserted} inserted, ${aggregate.updated} updated, ${aggregate.unchanged} unchanged, ${aggregate.rejected} rejected. Re-running the same file is safe — import is idempotent.`;
    });
  }

  function downloadReport() {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "food-composition-import-report.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkStatus(status: EntryStatus) {
    const entryIds = [...selected];
    if (entryIds.length === 0) return;
    await run(async () => {
      const result = await setEntryStatusBatch({ entryIds, status });
      setSelected(new Set());
      return `${result.updated} entr${result.updated === 1 ? "y" : "ies"} set to ${status}${result.failed ? `, ${result.failed} failed` : ""}.`;
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1>Food composition</h1>
        <p className="mt-3 text-sm text-marketing-muted">
          Select a source before importing. Review draft entries before
          publishing.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {["Entries", "Sources", "Import CSV"].map((label) => (
            <button
              key={label}
              className="desk-pill"
              aria-pressed={section === label}
              onClick={() => setSection(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {feedback ? (
        <p className="rounded-2xl border border-[#bfe3ca] bg-[#f3f9f4] p-4 text-sm text-[#1c573e]">
          {feedback}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-2xl border border-[#f0dfcc] bg-[#fcf8f3] p-4 text-sm text-[#8a5a2b]">
          {error}
        </p>
      ) : null}

      <section
        hidden={section !== "Sources"}
        className="rounded-3xl border border-[#dce6dc] bg-white p-6 shadow-xs"
      >
        <h3 className="font-bold text-[#183b2d]">Sources</h3>
        {sources === undefined ? (
          <p className="mt-3 text-sm text-[#657a6b]">Loading sources…</p>
        ) : sources.length === 0 ? (
          <p className="mt-3 text-sm text-[#657a6b]">
            No sources yet. Create one from the official table details — exact
            name, version, and jurisdiction.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {sources.map((source) => (
              <li
                key={source._id}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e3ede3] p-3 text-sm"
              >
                <button
                  type="button"
                  className={ghostButtonClass}
                  onClick={() => setSelectedSourceId(source._id)}
                >
                  {selectedSourceId === source._id ? "Selected" : "Select"}
                </button>
                <span className="font-semibold text-[#183b2d]">
                  {source.name} · {source.version} · {source.jurisdiction}
                </span>
                <span className="rounded-full bg-[#edf4ec] px-2 py-0.5 text-xs font-semibold text-[#31543a]">
                  {source.status}
                </span>
                {source.reviewedAt ? (
                  <span className="text-xs text-[#657a6b]">
                    reviewed {new Date(source.reviewedAt).toLocaleDateString()}
                  </span>
                ) : null}
                <span className="ml-auto flex gap-2">
                  {source.status !== "approved" ? (
                    <button
                      type="button"
                      disabled={busy}
                      className={ghostButtonClass}
                      onClick={() =>
                        void run(async () => {
                          await setSourceStatus({
                            sourceId: source._id,
                            status: "approved",
                          });
                          return `Source ${source.name} approved.`;
                        })
                      }
                    >
                      Approve
                    </button>
                  ) : null}
                  {source.status !== "archived" ? (
                    <button
                      type="button"
                      disabled={busy}
                      className={ghostButtonClass}
                      onClick={() =>
                        void run(async () => {
                          await setSourceStatus({
                            sourceId: source._id,
                            status: "archived",
                          });
                          return `Source ${source.name} archived.`;
                        })
                      }
                    >
                      Archive
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["name", "Source name"],
              ["version", "Version"],
              ["jurisdiction", "Jurisdiction"],
              ["sourceUrl", "Source URL (optional)"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="text-xs font-semibold text-[#31543a]">
              {label}
              <input
                className={inputClass}
                value={sourceForm[field]}
                onChange={(event) =>
                  setSourceForm({ ...sourceForm, [field]: event.target.value })
                }
              />
            </label>
          ))}
          <label className="text-xs font-semibold text-[#31543a] sm:col-span-2">
            Notes (optional)
            <input
              className={inputClass}
              value={sourceForm.notes}
              onChange={(event) =>
                setSourceForm({ ...sourceForm, notes: event.target.value })
              }
            />
          </label>
        </div>
        <button
          type="button"
          disabled={busy}
          className={`${buttonClass} mt-4`}
          onClick={() => void handleCreateSource()}
        >
          Create / select source
        </button>
      </section>

      <section
        hidden={section !== "Import CSV"}
        className="rounded-3xl border border-[#dce6dc] bg-white p-6 shadow-xs"
      >
        <h3 className="font-bold text-[#183b2d]">Import CSV</h3>
        <p className="mt-1 text-sm text-[#657a6b]">
          Choose a CSV to check its rows before importing. Rejected rows stay in
          your browser.
        </p>
        <input
          type="file"
          accept=".csv,text/csv"
          className="mt-4 block text-sm"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        {csvName ? (
          <p className="mt-2 text-sm text-[#31543a]">
            {csvName}: {preview.valid} valid, {preview.rejected} rejected,{" "}
            {csvErrors.length} parse error(s)
          </p>
        ) : null}
        {csvErrors.length > 0 ? (
          <ul className="mt-2 max-h-32 overflow-y-auto text-xs text-[#8a5a2b]">
            {csvErrors.slice(0, 50).map((parseError, i) => (
              <li key={i}>
                Line {parseError.line}: {parseError.message}
              </li>
            ))}
          </ul>
        ) : null}
        {csvEntries.length > 0 ? (
          <div className="mt-3 max-h-80 overflow-y-auto rounded-2xl border border-[#e3ede3]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f7f2] text-[#31543a]">
                <tr>
                  <th className="p-2">Line</th>
                  <th className="p-2">Food</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Errors / warnings</th>
                </tr>
              </thead>
              <tbody>
                {preview.results.slice(0, 100).map((result) => (
                  <tr key={result.index} className="border-t border-[#eef3ee]">
                    <td className="p-2">{csvEntries[result.index]?.line}</td>
                    <td className="p-2">
                      {result.canonicalName || "(unnamed)"}
                    </td>
                    <td className="p-2">{result.ok ? "valid" : "rejected"}</td>
                    <td className="p-2">
                      {[...result.errors, ...result.warnings].join("; ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || preview.valid === 0}
            className={buttonClass}
            onClick={() => void handleImport()}
          >
            Import valid rows as draft
          </button>
          {report ? (
            <button
              type="button"
              className={ghostButtonClass}
              onClick={downloadReport}
            >
              Download import report
            </button>
          ) : null}
        </div>
        {report && report.rows.some((row) => row.result === "rejected") ? (
          <ul className="mt-3 max-h-40 overflow-y-auto text-xs text-[#8a5a2b]">
            {report.rows
              .filter((row) => row.result === "rejected")
              .map((row, i) => (
                <li key={i}>
                  {row.canonicalName}: {row.errors.join("; ")}
                </li>
              ))}
          </ul>
        ) : null}
      </section>

      <section
        hidden={section !== "Entries"}
        className="rounded-3xl border border-[#dce6dc] bg-white p-6 shadow-xs"
      >
        <h3 className="font-bold text-[#183b2d]">Entries</h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(["draft", "approved", "archived", "all"] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={
                statusFilter === status ? buttonClass : ghostButtonClass
              }
              onClick={() => {
                setStatusFilter(status);
                setSelected(new Set());
              }}
            >
              {status}
            </button>
          ))}
          <input
            className="min-w-48 flex-1 rounded-xl border border-[#d2e0d3] px-3 py-2 text-sm"
            placeholder="Search loaded entries…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={ghostButtonClass}
            onClick={() =>
              setSelected(new Set(visibleEntries.map((entry) => entry._id)))
            }
          >
            Select all on page
          </button>
          <button
            type="button"
            disabled={busy || selected.size === 0}
            className={buttonClass}
            onClick={() => void handleBulkStatus("approved")}
          >
            Approve selected ({selected.size})
          </button>
          <button
            type="button"
            disabled={busy || selected.size === 0}
            className={ghostButtonClass}
            onClick={() => void handleBulkStatus("archived")}
          >
            Archive selected
          </button>
        </div>
        {entriesPage.status === "LoadingFirstPage" ? (
          <p className="mt-4 text-sm text-[#657a6b]">Loading entries…</p>
        ) : visibleEntries.length === 0 ? (
          <p className="mt-4 text-sm text-[#657a6b]">
            No entries match. Import a CSV into a selected source to create
            drafts.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {visibleEntries.map((entry) => (
              <li
                key={entry._id}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e3ede3] p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selected.has(entry._id)}
                  onChange={(event) => {
                    const next = new Set(selected);
                    if (event.target.checked) next.add(entry._id);
                    else next.delete(entry._id);
                    setSelected(next);
                  }}
                />
                <span className="font-semibold text-[#183b2d]">
                  {entry.canonicalName}
                </span>
                <span className="text-[#657a6b]">{entry.nameAm}</span>
                <span className="text-xs text-[#657a6b]">
                  {entry.foodGroup} · {entry.basis} · {entry.energyKcal} kcal ·{" "}
                  {entry.proteinG}g protein
                  {entry.allergens.length
                    ? ` · allergens: ${entry.allergens.join(", ")}`
                    : ""}
                </span>
                <span className="rounded-full bg-[#edf4ec] px-2 py-0.5 text-xs font-semibold text-[#31543a]">
                  {entry.status}
                </span>
                {entry.reviewedAt ? (
                  <span className="text-xs text-[#657a6b]">
                    reviewed {new Date(entry.reviewedAt).toLocaleDateString()}
                  </span>
                ) : null}
                <span className="ml-auto flex gap-2">
                  {entry.status !== "approved" ? (
                    <button
                      type="button"
                      disabled={busy}
                      className={ghostButtonClass}
                      onClick={() =>
                        void run(async () => {
                          await setEntryStatus({
                            entryId: entry._id,
                            status: "approved",
                          });
                          return `${entry.canonicalName} approved.`;
                        })
                      }
                    >
                      Approve
                    </button>
                  ) : null}
                  {entry.status !== "archived" ? (
                    <button
                      type="button"
                      disabled={busy}
                      className={ghostButtonClass}
                      onClick={() =>
                        void run(async () => {
                          await setEntryStatus({
                            entryId: entry._id,
                            status: "archived",
                          });
                          return `${entry.canonicalName} archived.`;
                        })
                      }
                    >
                      Archive
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {entriesPage.status === "CanLoadMore" ? (
          <button
            type="button"
            className={`${ghostButtonClass} mt-4`}
            onClick={() => entriesPage.loadMore(50)}
          >
            Load more
          </button>
        ) : null}
      </section>
    </div>
  );
}
