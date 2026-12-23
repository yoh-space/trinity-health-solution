/**
 * Today prioritization (UX Phase 2): the highest-priority active care
 * request surfaces first on signed-in Home. Closed requests and empty
 * states are omitted, never shown as empty metrics.
 */
export type TodayRequest = {
  status: string;
  createdAt?: number;
  updatedAt?: number;
};

const ACTIVE_PRIORITY: Record<string, number> = {
  contacted: 0,
  inReview: 1,
  submitted: 2,
};

export function pickTodayRequest<T extends TodayRequest>(
  requests: readonly T[] | undefined,
): T | null {
  if (!requests?.length) return null;
  const active = requests.filter(
    (request) => ACTIVE_PRIORITY[request.status] !== undefined,
  );
  if (!active.length) return null;
  return [...active].sort((a, b) => {
    const byPriority =
      ACTIVE_PRIORITY[a.status] - ACTIVE_PRIORITY[b.status];
    if (byPriority !== 0) return byPriority;
    return (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0);
  })[0];
}
