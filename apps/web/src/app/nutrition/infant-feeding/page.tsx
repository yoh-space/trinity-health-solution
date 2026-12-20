import { ProfileService } from "@/components/nutrition/ProfileService";
import { InfantFeeding } from "@/components/nutrition/InfantFeeding";
export const metadata = { title: "Infant Feeding | Trinity Health Solution" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ person?: string; menu?: string }>;
}) {
  const { person, menu } = await searchParams;
  return (
    <ProfileService person={person} menu={menu} service="infant-feeding">
      <InfantFeeding />
    </ProfileService>
  );
}
