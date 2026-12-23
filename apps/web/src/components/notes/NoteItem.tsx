import Link from "next/link";
import DeleteNote from "./DeleteNote";
export type Note = {
  _id: string;
  title: string;
  content: string;
  summary?: string;
  _creationTime: number;
};
export default function NoteItem({ note }: { note: Note }) {
  return (
    <li className="flex items-center gap-4 py-4">
      <Link
        className="min-w-0 flex-1 break-words font-bold hover:underline"
        href={"/notes/" + note._id}
      >
        {note.title}
      </Link>
      <time className="hidden text-sm text-marketing-muted sm:block">
        {new Date(note._creationTime).toLocaleDateString()}
      </time>
      <DeleteNote note={note} />
    </li>
  );
}
