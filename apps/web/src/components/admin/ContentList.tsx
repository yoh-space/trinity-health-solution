"use client";
import Image from "next/image";

import { EducationItem } from "./types";

type Props = {
  items: EducationItem[] | undefined;
  search: string;
  status: "all" | "draft" | "published";
  onSearch: (value: string) => void;
  onStatus: (value: "all" | "draft" | "published") => void;
  onEdit: (item: EducationItem) => void;
  onPreview: (item: EducationItem) => void;
  onPublish: (item: EducationItem) => void;
  onRemove: (item: EducationItem) => void;
  onSeed: () => void;
  seeding: boolean;
};

export function ContentList({
  items,
  search,
  status,
  onSearch,
  onStatus,
  onEdit,
  onPreview,
  onPublish,
  onRemove,
  onSeed,
  seeding,
}: Props) {
  const filtered = items?.filter((item) => {
    const matchesStatus = status === "all" || item.status === status;
    const query = search.trim().toLocaleLowerCase();
    const matchesQuery =
      !query ||
      `${item.title} ${item.titleAm} ${item.category}`
        .toLocaleLowerCase()
        .includes(query);
    return matchesStatus && matchesQuery;
  });

  return (
    <section className="desk-panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Publishing queue</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSeed}
            disabled={seeding}
            className="rounded-full border border-marketing-line px-3 py-1.5 text-xs font-bold text-marketing-forest hover:bg-marketing-sage disabled:opacity-50"
          >
            {seeding ? "Loading..." : "Load starter library"}
          </button>
          <span className="rounded-full bg-marketing-sage px-3 py-1.5 text-xs font-bold text-marketing-muted">
            {items?.length ?? 0} total
          </span>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search title or category"
          className="rounded-xl border border-marketing-line bg-marketing-sage px-3 py-2.5 text-sm text-marketing-forest outline-none placeholder:text-marketing-muted focus:border-marketing-primary"
        />
        <div className="flex rounded-xl border border-marketing-line p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => onStatus("all")}
            className={`rounded-lg px-3 py-2 ${status === "all" ? "bg-marketing-primary text-marketing-canvas" : "text-marketing-muted"}`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => onStatus("draft")}
            className={`rounded-lg px-3 py-2 ${status === "draft" ? "bg-marketing-primary text-marketing-canvas" : "text-marketing-muted"}`}
          >
            Drafts
          </button>
          <button
            type="button"
            onClick={() => onStatus("published")}
            className={`rounded-lg px-3 py-2 ${status === "published" ? "bg-marketing-primary text-marketing-canvas" : "text-marketing-muted"}`}
          >
            Live
          </button>
        </div>
      </div>
      <div className="mt-6 grid gap-3">
        {items === undefined && (
          <p className="text-sm text-marketing-muted">Loading content…</p>
        )}
        {filtered?.map((item) => (
          <article
            className="rounded-2xl bg-marketing-sage p-4 transition hover:bg-marketing-sage"
            key={item._id}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                {item.coverImageUrl ? (
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-marketing-line bg-black/20">
                    <Image
                      unoptimized
                      fill
                      src={item.coverImageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-marketing-sage text-xs font-bold text-marketing-primary">
                    NOTE
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-bold tracking-[0.12em] text-marketing-primary">
                    {item.status.toUpperCase()} · {item.category}
                  </p>
                  <h3 className="mt-1 font-bold text-sm text-marketing-forest">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-marketing-muted">
                    {item.titleAm}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-marketing-sage px-2.5 py-1 text-[11px] font-medium text-marketing-muted">
                {item.readMinutes} min
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 pt-2 border-t border-marketing-line">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-marketing-primary"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onPreview(item)}
                className="rounded-full border border-marketing-line px-3 py-1.5 text-xs font-bold"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => onPublish(item)}
                className="rounded-full border border-marketing-line px-3 py-1.5 text-xs font-bold"
              >
                {item.status === "published" ? "Unpublish" : "Publish"}
              </button>
              <button
                type="button"
                onClick={() => onRemove(item)}
                className="rounded-full border border-[#f0b6a8]/50 px-3 py-1.5 text-xs font-bold text-marketing-alert"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
        {filtered?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-marketing-line p-5 text-sm text-marketing-muted">
            No content matches this filter.
          </p>
        )}
      </div>
    </section>
  );
}
