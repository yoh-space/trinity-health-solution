export function portalTab(tab: string | null) {
  return tab &&
    ["requests", "new-request", "appointments", "saved", "profile"].includes(
      tab,
    )
    ? tab
    : "overview";
}
