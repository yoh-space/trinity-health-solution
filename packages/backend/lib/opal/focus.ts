// An explicit choice overrides topic detection, including for short follow-ups.
export const topics = {
  auto: ["Automatic", "ራስ-ሰር"],
  general: ["General", "አጠቃላይ"],
  nutrition: ["Food and meals", "ምግብና አመጋገብ"],
  feeding: ["Child feeding", "የሕፃናት አመጋገብ"],
  pregnancy: ["Pregnancy", "እርግዝና"],
  nursing: ["Breastfeeding", "ጡት ማጥባት"],
};
export type Topic = keyof typeof topics;
export function focus(text: string, chosen: Topic = "auto") {
  if (chosen !== "auto") return chosen;
  if (
    /\b(?:weaning|solids|baby food|infant feeding|complementary feeding|feed my baby)\b|ተጨማሪ ምግብ|የሕፃናት አመጋገብ/i.test(
      text,
    )
  )
    return "feeding";
  if (
    /\b(?:foods?|meals?|eat(?:ing)?|diets?|dietary|nutrition|allerg(?:y|ies|ens?)|breakfast|dinner|lunch|snacks?|recipes?|injera|shiro|lentils?|protein|grains?)\b|ምግብ|አመጋገብ|አለርጂ|እንጀራ|ሽሮ|ቁርስ|ምሳ|እራት/i.test(
      text,
    )
  )
    return "nutrition";
  if (/breastfeed|lactation|nursing|ጡት/i.test(text)) return "nursing";
  if (/pregnan|trimester|antenatal|እርግዝና/i.test(text)) return "pregnancy";
  return "general";
}
