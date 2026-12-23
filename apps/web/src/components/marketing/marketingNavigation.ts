import {
  Baby,
  BookOpen,
  Heart,
  Leaf,
  Calculator,
  Table2,
  ClipboardList,
  Stethoscope,
  Utensils,
} from "lucide-react";

export const serviceAnchors = {
  maternal: "antenatal-care",
  breastfeeding: "lactation-infant-feeding",
  child: "wash-infection-prevention",
};

type Translate = (en: string, am: string) => string;

/** Full nutrition tools list — hub cards and in-section "All tools". */
export function nutritionTools(t: Translate) {
  return [

        {
          icon: Leaf,
          href: "/nutrition",
          label: t("Nutrition overview", "የአመጋገብ መመሪያ"),
          detail: t(
            "Explore feeding guidance by age",
            "በዕድሜ የተከፋፈለ የአመጋገብ ምክር",
          ),
        },
        {
          icon: Utensils,
          href: "/nutrition/meal-plans",
          label: t("Meal plans", "የምግብ ዕቅዶች"),
          detail: t(
            "Plan with Opal or ask the Trinity team",
            "ከኦፓል ጋር ያቅዱ ወይም የትሪኒቲን ቡድን ይጠይቁ",
          ),
        },
        {
          icon: ClipboardList,
          href: "/nutrition/ncd",
          label: t("NCD nutrition", "ለማይተላለፉ በሽታዎች"),
          detail: t("Plan around health goals", "በጤና ግብዎ መሠረት ያቅዱ"),
        },
        {
          icon: Baby,
          href: "/nutrition/infant-feeding",
          label: t("Infant & child feeding", "የህፃናት አመጋገብ"),
          detail: t("From birth through age five", "ከልደት እስከ አምስት ዓመት"),
        },
        {
          icon: Calculator,
          href: "/nutrition/calculator",
          label: t("Nutrition calculator", "የአመጋገብ ማስያ"),
          detail: t("BMI, calories and protein", "BMI፣ ካሎሪና ፕሮቲን"),
        },
        {
          icon: Table2,
          href: "/nutrition/food-composition",
          label: t("Food composition", "የምግብ ይዘት"),
          detail: t("Compare nutrients by portion", "በመጠን ያወዳድሩ"),
        },
        {
          icon: BookOpen,
          href: "/nutrition/recipes",
          label: t("My recipes", "የምግብ አሰራሮቼ"),
          detail: t("Add ingredients and servings", "ግብዓቶችንና መጠንን ያስገቡ"),
        },
        ];
}

/**
 * Consolidated header navigation. Food composition and My recipes
 * stay reachable from the Nutrition hub and "All tools", not the
 * header; Ask Opal is carried by the header CTA alone.
 */
export function headerNavigation(t: Translate) {
  const tools = nutritionTools(t);
  const headerTools = tools.filter(
    (tool) =>
      tool.href !== "/nutrition/food-composition" &&
      tool.href !== "/nutrition/recipes",
  );
  return [
    { id: "home", href: "/", label: t("Home", "ዋና ገጽ") },
    {
      id: "services",
      label: t("Services", "አገልግሎቶች"),
      href: "/services",
      items: [
        {
          icon: Stethoscope,
          href: `/services#${serviceAnchors.maternal}`,
          label: t("Maternal care", "የእናቶች እንክብካቤ"),
          detail: t(
            "Planning for pregnancy and prenatal care",
            "የእርግዝና ዝግጅትና ክትትል",
          ),
        },
        {
          icon: Heart,
          href: `/services#${serviceAnchors.breastfeeding}`,
          label: t("Breastfeeding support", "የጡት ማጥባት ድጋፍ"),
          detail: t("Feeding and lactation guidance", "የጡት ወተትና የአመጋገብ ምክር"),
        },
        {
          icon: Baby,
          href: `/services#${serviceAnchors.child}`,
          label: t("Infant & child care", "የጨቅላና የህፃናት እንክብካቤ"),
          detail: t(
            "Safe water, hygiene and infection prevention",
            "ንጹህ ውሃ፣ ንጽህናና በሽታን መከላከል",
          ),
        },
        {
          icon: Utensils,
          href: "/nutrition",
          label: t("Nutrition & dietetics", "ምግብና አመጋገብ"),
          detail: t(
            "Meal planning and nutrition tools",
            "የምግብ ዕቅድና የአመጋገብ መሣሪያዎች",
          ),
        },
      ],
    },
    {
      id: "nutrition",
      label: t("Nutrition", "አመጋገብ"),
      href: "/nutrition",
      items: headerTools,
    },
    { id: "learn", href: "/learn", label: t("Learn", "ትምህርቶች") },
    { id: "products", href: "/products", label: t("Products", "ምርቶች") },
    { id: "about", href: "/about", label: t("About", "ስለ እኛ") },
  ];
}
