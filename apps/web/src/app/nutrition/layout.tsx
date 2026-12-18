import { Guide } from "@/components/marketing/Guide";
import { NutritionFrame } from "@/components/nutrition/NutritionFrame";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Guide>
      <NutritionFrame>{children}</NutritionFrame>
    </Guide>
  );
}
