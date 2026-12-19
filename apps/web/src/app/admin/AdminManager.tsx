"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, usePaginatedQuery } from "convex/react";
import { anyApi } from "convex/server";
import { Plus, CheckCircle2, ShieldAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Workspace, adminTab } from "@/components/desk/Workspace";
import { Overview } from "@/components/desk/Overview";
import { Drawer } from "@/components/desk/Drawer";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { ContentList } from "@/components/admin/ContentList";
import { ContentPreview } from "@/components/admin/ContentPreview";
import {
  EducationForm,
  EducationItem,
  EDUCATION_CATEGORIES,
  emptyEducationForm,
  formFromItem,
} from "@/components/admin/types";

import { AdminCharts } from "@/components/admin/AdminCharts";
import {
  AdminTriageQueue,
  CareRequestItem,
} from "@/components/admin/AdminTriageQueue";
import {
  AdminStaffRoster,
  TeamMemberItem,
} from "@/components/admin/AdminStaffRoster";
import {
  AdminAppointments,
  AppointmentItem,
} from "@/components/admin/AdminAppointments";
import { ServicesStudio } from "@/components/admin/services/ServicesStudio";
import { ProductsStudio } from "@/components/admin/products/ProductsStudio";
import { NutritionStudio } from "@/components/admin/nutrition/NutritionStudio";

type BoundedCount = number | "100+";

function sumCounts(...counts: BoundedCount[]): BoundedCount {
  if (counts.some((count) => count === "100+")) return "100+";
  let total = 0;
  for (const count of counts) {
    if (count !== "100+") total += count;
  }
  return total;
}

function chartCount(count: BoundedCount): number {
  return count === "100+" ? 100 : count;
}

export default function AdminManager() {
  // Active Navigation Tab
  const params = useSearchParams();
  const activeTab = adminTab(params.get("tab"));
  const [editor, setEditor] = useState(false);
  const filter = params.get("status");
  const type = params.get("type");
  const queueStatus =
    activeTab === "triage" &&
    (filter === "submitted" ||
      filter === "inReview" ||
      filter === "closed" ||
      filter === "contacted")
      ? filter
      : "all";
  const requestType =
    activeTab === "triage" && (type === "clinical" || type === "counselling")
      ? type
      : "all";

  // Convex Queries
  const content = useQuery(anyApi.education.listForAdmin) as
    | EducationItem[]
    | undefined;

  const adminOverview = useQuery(
    anyApi.careRequests.getAdminDashboardOverview,
  ) as
    | {
        counts: {
          clinical: {
            submitted: BoundedCount;
            inReview: BoundedCount;
            contacted: BoundedCount;
            closed: BoundedCount;
          };
          counselling: {
            submitted: BoundedCount;
            inReview: BoundedCount;
            contacted: BoundedCount;
            closed: BoundedCount;
          };
        };
      }
    | undefined;

  const [now] = useState(() => Date.now());
  const teamPaginationArgs = useMemo(
    () => ({
      paginationOpts: { numItems: 100, cursor: null },
      includeInactive: true,
    }),
    [],
  );

  const teamPage = useQuery(
    anyApi.staff.listTeamMembers,
    teamPaginationArgs,
  ) as { page: TeamMemberItem[] } | undefined;

  const queue = usePaginatedQuery(
    anyApi.careRequests.listAdminQueuePage,
    activeTab === "overview" || activeTab === "triage"
      ? { requestType, status: queueStatus }
      : "skip",
    { initialNumItems: 25 },
  );
  const adminQueuePage =
    queue.status === "LoadingFirstPage"
      ? undefined
      : {
          page: queue.results as Array<
            CareRequestItem & {
              assignedToProfileId?: string;
              assignedToName?: string;
            }
          >,
        };
  const upcomingAppointments = useQuery(
    anyApi.appointments.listUpcomingForAdmin,
    useMemo(() => ({ now }), [now]),
  ) as AppointmentItem[] | undefined;

  // Content Mutations
  const create = useMutation(anyApi.education.create);
  const update = useMutation(anyApi.education.update);
  const publish = useMutation(anyApi.education.publish);
  const remove = useMutation(anyApi.education.remove);
  const ensureSeedContent = useMutation(anyApi.education.ensureSeedContent);

  // Content Local State
  const [form, setForm] = useState<EducationForm>(emptyEducationForm);
  const [editingItem, setEditingItem] = useState<EducationItem | null>(null);
  const [previewItem, setPreviewItem] = useState<EducationItem | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "draft" | "published">("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const categoryOptions = useMemo(() => {
    const categories = new Map<string, string>();
    for (const value of [
      ...EDUCATION_CATEGORIES,
      ...(content ?? []).map((item) => item.category),
    ]) {
      const category = value.trim();
      const key = category.toLocaleLowerCase();
      if (category && !categories.has(key)) categories.set(key, category);
    }
    return [...categories.values()];
  }, [content]);

  const effectiveTeam = useMemo(() => teamPage?.page ?? [], [teamPage]);
  const effectiveAppointments = useMemo(
    () => upcomingAppointments ?? [],
    [upcomingAppointments],
  );

  const effectiveRequests: CareRequestItem[] = (adminQueuePage?.page ?? []).map(
    (request) => ({
      _id: request._id,
      requestType: request.requestType,
      status: request.status,
      contactMethod: request.contactMethod,
      contactDetails: request.contactDetails,
      requestSummary: request.requestSummary,
      assignedTo: request.assignedToProfileId,
      assignedStaffName: request.assignedToName,
      createdAt: request.createdAt,
    }),
  );

  const submitted = adminOverview
    ? sumCounts(
        adminOverview.counts.clinical.submitted,
        adminOverview.counts.counselling.submitted,
      )
    : undefined;
  const available = teamPage?.page.filter(
    (member) => member.active && member.availability === "available",
  ).length;

  // Content Category Distribution Breakdown
  const contentCategoryDistribution = useMemo(() => {
    const categories = [
      ...new Set(
        (content ?? []).map((item) => item.category.trim()).filter(Boolean),
      ),
    ];
    return categories.map((category) => {
      const items =
        content?.filter(
          (item) =>
            item.category.trim().toLocaleLowerCase() ===
            category.toLocaleLowerCase(),
        ) ?? [];
      return {
        category,
        published: items.filter((item) => item.status === "published").length,
        drafts: items.filter((item) => item.status === "draft").length,
      };
    });
  }, [content]);

  // Memoized Chart Data to prevent re-render thrashing
  const chartRequestCounts = useMemo(
    () =>
      adminOverview && {
        clinical: {
          submitted: chartCount(adminOverview.counts.clinical.submitted),
          inReview: chartCount(adminOverview.counts.clinical.inReview),
          contacted: chartCount(adminOverview.counts.clinical.contacted),
          closed: chartCount(adminOverview.counts.clinical.closed),
        },
        counselling: {
          submitted: chartCount(adminOverview.counts.counselling.submitted),
          inReview: chartCount(adminOverview.counts.counselling.inReview),
          contacted: chartCount(adminOverview.counts.counselling.contacted),
          closed: chartCount(adminOverview.counts.counselling.closed),
        },
      },
    [adminOverview],
  );

  const chartStaffDistribution = useMemo(() => {
    const clinicians = effectiveTeam.filter(
      (member) => member.role === "clinician" && member.active,
    );
    const counselors = effectiveTeam.filter(
      (member) => member.role === "counselor" && member.active,
    );
    const admins = effectiveTeam.filter(
      (member) => member.role === "admin" && member.active,
    );
    const caseload = (members: TeamMemberItem[]) =>
      members.reduce(
        (total, member) =>
          total +
          (member.openRequestCount === "100+" ? 100 : member.openRequestCount),
        0,
      );

    return {
      clinicians: {
        active: clinicians.length,
        available: clinicians.filter((m) => m.availability === "available")
          .length,
        caseload: caseload(clinicians),
      },
      counselors: {
        active: counselors.length,
        available: counselors.filter((m) => m.availability === "available")
          .length,
        caseload: caseload(counselors),
      },
      admins: {
        active: admins.length,
        available: admins.filter((m) => m.availability === "available").length,
        caseload: caseload(admins),
      },
    };
  }, [effectiveTeam]);

  const chartAppointmentSplit = useMemo(
    () => ({
      online: effectiveAppointments.filter((a) => a.format === "online").length,
      inPerson: effectiveAppointments.filter((a) => a.format === "inPerson")
        .length,
    }),
    [effectiveAppointments],
  );

  // Content Handlers
  function startNew() {
    setEditor(true);
    setEditingItem(null);
    setForm(emptyEducationForm);
    setMessage("");
    setError("");
  }

  function startEditing(item: EducationItem) {
    setEditor(true);
    setEditingItem(item);
    setForm(formFromItem(item));
    setMessage("");
    setError("");
  }

  function cancelEditing() {
    setEditor(false);
    setEditingItem(null);
    setForm(emptyEducationForm);
  }

  function setField(field: keyof EducationForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    const payload = {
      title: form.title,
      titleAm: form.titleAm,
      summary: form.summary,
      summaryAm: form.summaryAm,
      content: form.content,
      contentAm: form.contentAm,
      category: form.category,
      readMinutes: Number(form.readMinutes),
      ...(form.coverImageStorageId
        ? { coverImageStorageId: form.coverImageStorageId as any }
        : {}),
      ...(form.coverImageUrl ? { coverImageUrl: form.coverImageUrl } : {}),
    };
    try {
      if (editingItem) {
        await update({ id: editingItem._id, ...payload });
        setMessage("Changes saved. The current publication status was kept.");
      } else {
        await create(payload);
        setMessage("Draft saved. Preview it, then publish when ready.");
      }
      cancelEditing();
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : "Unable to save this learning item.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(item: EducationItem) {
    const nextPublished = item.status !== "published";
    const action = nextPublished ? "publish" : "unpublish";
    if (!window.confirm(`Are you sure you want to ${action} “${item.title}”?`))
      return;
    setMessage("");
    setError("");
    try {
      await publish({ id: item._id, publish: nextPublished });
      setMessage(
        nextPublished
          ? "Content published to web and mobile."
          : "Content moved back to draft.",
      );
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : `Unable to ${action} this item.`,
      );
    }
  }

  async function deleteItem(item: EducationItem) {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`))
      return;
    setMessage("");
    setError("");
    try {
      await remove({ id: item._id });
      if (editingItem?._id === item._id) cancelEditing();
      setMessage("Learning item deleted.");
    } catch (value) {
      setError(
        value instanceof Error ? value.message : "Unable to delete this item.",
      );
    }
  }

  async function seedContent() {
    setSeeding(true);
    setMessage("");
    setError("");
    try {
      const result = await ensureSeedContent();
      setMessage(
        `${result.inserted + result.legacyLinked} starter notes are now available.`,
      );
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : "Unable to load the starter learning library.",
      );
    } finally {
      setSeeding(false);
    }
  }

  return (
    <Workspace role="admin" tab={activeTab}>
      {/* Notifications / Alerts */}
      {(message || error) && (
        <div
          className={`mb-6 flex items-center gap-3 rounded-2xl px-5 py-3.5 text-xs font-medium shadow-xs ${
            error
              ? "border border-red-200 bg-[#fff5f2] text-[#933428]"
              : "border border-emerald-200 bg-[#f2f9f3] text-[#1e613b]"
          }`}
        >
          {error ? <ShieldAlert size={16} /> : <CheckCircle2 size={16} />}
          <span>{error || message}</span>
        </div>
      )}

      <div>
        {activeTab === "overview" && (
          <>
            <Overview
              admin
              submitted={submitted}
              review={
                adminOverview
                  ? sumCounts(
                      adminOverview.counts.clinical.inReview,
                      adminOverview.counts.counselling.inReview,
                    )
                  : undefined
              }
              available={available}
              appointments={upcomingAppointments}
            />
            {adminQueuePage ? (
              <AdminTriageQueue
                compact
                requests={effectiveRequests.slice(0, 5)}
                staffList={effectiveTeam}
              />
            ) : (
              <p>Loading requests…</p>
            )}
            {chartRequestCounts && (
              <details className="desk-report">
                <summary>Care and publishing reports</summary>
                <AdminCharts
                  requestStatusCounts={chartRequestCounts}
                  staffDistribution={chartStaffDistribution}
                  appointmentFormatSplit={chartAppointmentSplit}
                  contentCategoryDistribution={contentCategoryDistribution}
                />
              </details>
            )}
          </>
        )}

        {activeTab === "triage" && (
          <>
            {adminQueuePage ? (
              <AdminTriageQueue
                requests={effectiveRequests}
                statusFilter={queueStatus}
                roleFilter={requestType}
                staffList={effectiveTeam}
              />
            ) : (
              <p className="text-sm text-[#657a6b]">Loading care requests...</p>
            )}
            {queue.status === "CanLoadMore" && (
              <button
                className="desk-action mt-4"
                onClick={() => queue.loadMore(25)}
              >
                Load more requests
              </button>
            )}
          </>
        )}

        {activeTab === "roster" && (
          <AdminStaffRoster teamMembers={effectiveTeam} />
        )}

        {activeTab === "services-studio" && <ServicesStudio />}

        {activeTab === "products-studio" && <ProductsStudio />}

        {activeTab === "nutrition-studio" && <NutritionStudio />}

        {activeTab === "curriculum" && (
          <div className="space-y-5">
            <div className="desk-heading">
              <h1>Learning library</h1>
              <button
                type="button"
                onClick={startNew}
                className="flex items-center gap-2 rounded-full bg-[#1c573e] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#154631] active:scale-95"
              >
                <Plus size={15} />
                <span>New note</span>
              </button>
            </div>
            <div>
              {editor && (
                <Drawer
                  title={
                    editingItem ? "Edit learning note" : "New learning note"
                  }
                  wide
                  close={cancelEditing}
                >
                  {error && <p role="alert">{error}</p>}
                  <ContentEditor
                    form={form}
                    categories={categoryOptions}
                    editing={Boolean(editingItem)}
                    saving={saving}
                    onChange={setField}
                    onSubmit={save}
                    onCancel={cancelEditing}
                  />
                </Drawer>
              )}
              <ContentList
                items={content}
                search={search}
                status={status}
                onSearch={setSearch}
                onStatus={setStatus}
                onEdit={startEditing}
                onPreview={setPreviewItem}
                onPublish={togglePublished}
                onRemove={deleteItem}
                onSeed={seedContent}
                seeding={seeding}
              />
            </div>
          </div>
        )}

        {activeTab === "appointments" && (
          <AdminAppointments appointments={effectiveAppointments} />
        )}
      </div>

      {/* Floating Preview Modal */}
      {activeTab === "curriculum" && previewItem && (
        <ContentPreview
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </Workspace>
  );
}
