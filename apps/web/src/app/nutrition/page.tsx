import { NutritionHub } from "@/components/nutrition/NutritionHub";
export const metadata = {
  title: "Nutrition Plans | Trinity Health Solution",
  description:
    "Reviewed infant feeding guidance and structured nutrition planning for families in English and Amharic.",
  alternates: {
    canonical: "/nutrition",
    languages: {
      "en-US": "/nutrition",
      "am-ET": "/nutrition",
      "x-default": "/nutrition",
    },
  },
};

export default function Page() {
  return <NutritionHub />;
}
