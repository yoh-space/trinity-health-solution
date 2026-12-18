import { ConsultationRequestForm } from "@/components/portal/ConsultationRequestForm";

export const metadata = { title: "Request support | Trinity Health Solution" };

export default async function NewConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  return (
    <ConsultationRequestForm
      mealPlanning={(await searchParams).topic === "meal-planning"}
    />
  );
}
