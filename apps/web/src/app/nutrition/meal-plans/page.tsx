import { ProfileService } from "@/components/nutrition/ProfileService";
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

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ person?: string; menu?: string }>;
}) {
  const { person, menu } = await searchParams;
  return (
    <ProfileService person={person} menu={menu} service="meal-plans">
      <MealPlanBuilder />
    </ProfileService>
  );
}
