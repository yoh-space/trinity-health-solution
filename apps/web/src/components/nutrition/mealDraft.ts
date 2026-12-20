// Only reversible choices belong here. Consent and allergy review stay local.
export type MealDraft = {
  ready: boolean;
  age: string;
  weight: string;
  health: string;
  foods: string[];
  recipes: string[];
  excluded: string[];
  selected: string[];
  days: string;
  start: string;
};
export type ScopedDraft = { scope: string; values: Partial<MealDraft> };
export function updateDraft(
  current: ScopedDraft,
  change: ScopedDraft,
): ScopedDraft {
  if (current.scope !== change.scope) return change;
  return {
    scope: current.scope,
    values: { ...current.values, ...change.values },
  };
}
