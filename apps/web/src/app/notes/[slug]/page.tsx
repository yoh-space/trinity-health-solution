import NoteDetails from "@/components/notes/NoteDetails";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <NoteDetails noteId={(await params).slug} />;
}
