import { ConsultationRequestForm } from "@/components/portal/ConsultationRequestForm";

export const metadata = { title: "Request support | Trinity Health Solution" };

export default async function NewConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; person?: string }>;
}) {
  return (
    <ConsultationRequestForm
      person={(await searchParams).person}
      mealPlanning={(await searchParams).topic === "meal-planning"}
    />
  );
}
