import type { Pyramid } from "@/lib/api";

// Each tier is wider than the one above, which draws the pyramid. The notes stay plain text.
const TIERS = [
  { layer: "top", title: "Top notes", width: "w-4/6" },
  { layer: "heart", title: "Heart notes", width: "w-5/6" },
  { layer: "base", title: "Base notes", width: "w-full" },
] as const;

function NoteList({ notes }: { notes: Pyramid["top"] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1">
      {notes.map((note) => (
        <li key={note.name}>{note.name}</li>
      ))}
    </ul>
  );
}

export default function NotesPyramid({ pyramid }: { pyramid: Pyramid }) {
  const tiers = TIERS.filter(({ layer }) => pyramid[layer].length);
  const loose = pyramid.unspecified;

  return (
    <section aria-labelledby="notes-heading" className="flex flex-col gap-2 text-center">
      <h2 id="notes-heading" className="font-serif text-2xl">
        Notes
      </h2>
      {tiers.map(({ layer, title, width }) => (
        <div key={layer} className={`border-line mx-auto rounded-md border bg-white p-3 ${width}`}>
          <h3 className="text-muted mb-1 text-xs tracking-wide uppercase">{title}</h3>
          <NoteList notes={pyramid[layer]} />
        </div>
      ))}
      {loose.length > 0 && (
        <div className="border-line rounded-md border bg-white p-3">
          <h3 className="text-muted mb-1 text-xs tracking-wide uppercase">
            {tiers.length > 0 ? "Other notes" : "Listed without a pyramid"}
          </h3>
          <NoteList notes={loose} />
        </div>
      )}
      {tiers.length === 0 && loose.length === 0 && <p>No notes are listed for this perfume.</p>}
    </section>
  );
}
