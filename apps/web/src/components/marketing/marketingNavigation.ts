import {
  Baby,
  BookOpen,
  Heart,
  Leaf,
  MessageCircle,
  Salad,
  Stethoscope,
  Utensils,
} from "lucide-react";

export const serviceAnchors = {
  maternal: "antenatal-care",
  breastfeeding: "lactation-infant-feeding",
  child: "wash-infection-prevention",
};

export function marketingNavigation(t: (en: string, am: string) => string) {
  return [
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
          icon: MessageCircle,
          href: "/ask-opal",
          label: t("Ask Opal", "ኦፓልን ይጠይቁ"),
          detail: t("Ask a question about family health", "ስለቤተሰብ ጤና ይጠይቁ"),
        },
      ],
    },
    {
      id: "nutrition",
      label: t("Nutrition", "አመጋገብ"),
      href: "/nutrition",
      items: [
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
            "Build a meal plan for your family",
            "ለቤተሰብዎ የምግብ ዕቅድ ያዘጋጁ",
          ),
        },
        {
          icon: Salad,
          href: "/learn/pregnancy-nutrition-variety",
          label: t("Pregnancy nutrition", "የእርግዝና አመጋገብ"),
          detail: t("Eating well during pregnancy", "በእርግዝና ወቅት የተመጣጠነ ምግብ"),
        },
        {
          icon: BookOpen,
          href: "/learn/child-complementary-feeding",
          label: t("Infant & child feeding", "የጨቅላና የህፃናት አመጋገብ"),
          detail: t(
            "Introducing foods from six months",
            "ከስድስት ወር ጀምሮ ተጨማሪ ምግብ",
          ),
        },
      ],
    },
    { id: "learn", href: "/learn", label: t("Learn", "ትምህርቶች") },
    { id: "products", href: "/products", label: t("Products", "ምርቶች") },
    { id: "contact", href: "/#contact", label: t("Contact", "ያግኙን") },
  ];
}
