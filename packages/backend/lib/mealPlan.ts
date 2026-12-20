type Choice = {
  slot: string;
  totals: { energyKcal: number };
  ingredients: { grams: number }[];
};
export function validateMenu(
  text: string,
  choices: Choice[],
  slots: string[],
  days: number,
) {
  const result: unknown = JSON.parse(
    text
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, ""),
  );
  if (!Array.isArray(result) || result.length !== slots.length * days)
    throw Error("PLAN_INCOMPLETE");
  const used = new Set<number>();
  const meals = result.map((rows: unknown, index) => {
    if (!Array.isArray(rows) || !rows.length || rows.length > 10)
      throw Error("INVALID_MEAL");
    const seen = new Set<number>();
    let grams = 0,
      energy = 0;
    const items = rows.map((pair: unknown) => {
      if (!Array.isArray(pair) || pair.length !== 2)
        throw Error("INVALID_ITEM");
      const [id, units] = pair;
      const item = choices[id];
      if (
        !Number.isInteger(id) ||
        !item ||
        seen.has(id) ||
        !Number.isFinite(units) ||
        units < 0.01 ||
        units > (item.slot === "any" ? 6 : 2) ||
        (item.slot !== "any" && item.slot !== slots[index % slots.length])
      )
        throw Error("INVALID_ITEM");
      seen.add(id);
      used.add(id);
      grams += item.ingredients.reduce((sum, i) => sum + i.grams * units, 0);
      energy += item.totals.energyKcal * units;
      return { id: id as number, units: units as number };
    });
    if (!(grams > 0 && grams <= 1500 && energy > 0 && energy <= 1800))
      throw Error("INVALID_PORTION");
    return items;
  });
  if (choices.some((choice, id) => choice.slot !== "any" && !used.has(id)))
    throw Error("RECIPE_MISSING");
  return meals;
}

export function documentNames(
  chunks?: { retrievedContext?: { title?: string; text?: string } }[],
) {
  const titles =
    chunks?.flatMap(({ retrievedContext: r }) =>
      r?.text?.trim() && r.title?.trim() ? [r.title.trim().slice(0, 180)] : [],
    ) ?? [];
  return [...new Set(titles)].slice(0, 8);
}

// Treat common aliases as one exclusion family. Preserve unfamiliar catalog tags.
export function allergenConflict(tags: string[], excluded: string[]) {
  const aliases = new Map([
    ["milk", "dairy"],
    ["ወተት", "dairy"],
    ["eggs", "egg"],
    ["እንቁላል", "egg"],
    ["soybean", "soy"],
    ["soya", "soy"],
    ["አኩሪ አተር", "soy"],
    ["ሰሊጥ", "sesame"],
    ["peanuts", "nuts"],
    ["peanut", "nuts"],
    ["tree nuts", "nuts"],
    ["tree nut", "nuts"],
    ["groundnuts", "nuts"],
    ["ለውዝ", "nuts"],
    ["ኦቾሎኒ", "nuts"],
    ["ዓሣ", "fish"],
    ["ስንዴ", "wheat"],
  ]);
  function normalize(tag: string) {
    const value = tag.trim().toLowerCase();
    return aliases.get(value) ?? value;
  }
  const blocked = new Set(excluded.map(normalize));
  return tags.some((tag) => blocked.has(normalize(tag)));
}
