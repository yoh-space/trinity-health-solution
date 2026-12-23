export function portalTab(tab: string | null) {
  return tab &&
    ["requests", "new-request", "appointments", "saved", "profile"].includes(
      tab,
    )
    ? tab
    : "overview";
}

export const requestStatuses = [
  "submitted",
  "inReview",
  "contacted",
  "closed",
] as const;
export type RequestStatus = (typeof requestStatuses)[number];
export function requestFilter(value: string | null) {
  return requestStatuses.find((status) => status === value) ?? "all";
}
export function requestsHref(status: RequestStatus | "all", request?: string) {
  const params = new URLSearchParams({ tab: "requests" });
  if (status !== "all") params.set("status", status);
  if (request) params.set("request", request);
  return "/portal?" + params.toString();
}
