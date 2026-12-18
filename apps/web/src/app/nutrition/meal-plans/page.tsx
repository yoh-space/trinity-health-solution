import { MealPlanBuilder } from "@/components/nutrition/MealPlanBuilder";
export const metadata = {
  title: "Build a Meal Plan | Trinity Health Solution",
  description:
    "Plan meals with Opal using your available ingredients, recipes and health preferences or request a plan from Trinity.",
  alternates: {
    canonical: "/nutrition/meal-plans",
    languages: {
      "en-US": "/nutrition/meal-plans",
      "am-ET": "/nutrition/meal-plans",
      "x-default": "/nutrition/meal-plans",
    },
  },
};

export default function Page() {
  return <MealPlanBuilder />;
}
