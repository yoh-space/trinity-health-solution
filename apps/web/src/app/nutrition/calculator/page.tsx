import { ProfileService } from "@/components/nutrition/ProfileService";
import { NutritionCalculator } from "@/components/nutrition/NutritionCalculator";
export const metadata = { title: "Calculator | Trinity Health Solution" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ person?: string; menu?: string }>;
}) {
  const { person, menu } = await searchParams;
  return (
    <ProfileService person={person} menu={menu} service="calculator">
      <NutritionCalculator />
    </ProfileService>
  );
}
