import { MealPlanBuilder } from "@/components/nutrition/MealPlanBuilder";
export const metadata = {
  title: "Build a Meal Plan | Trinity Health Solution",
  description:
    "Create a meal plan from reviewed recipes with audience, goal, and allergen filters.",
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
