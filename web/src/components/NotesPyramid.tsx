import type { Pyramid } from "@/lib/api";
import { SHADES } from "@/lib/wheel";

// A perfume opens with its top notes, moves to the heart and lingers on the base. The vial
// shows those as three layers of one liquid in the perfume's own colour, lightest on top.
// The notes stay plain text under a heading, so the colours are never the only cue.
const LAYERS = [
  { layer: "top", title: "Top notes", strength: 30 },
  { layer: "heart", title: "Heart notes", strength: 62 },
  { layer: "base", title: "Base notes", strength: 100 },
] as const;

function NoteList({ notes }: { notes: Pyramid["top"] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-lg leading-snug">
      {notes.map((note) => (
        <li key={note.name}>{note.name}</li>
      ))}
    </ul>
  );
}

type Props = { pyramid: Pyramid; family?: string };

export default function NotesPyramid({ pyramid, family }: Props) {
  const layers = LAYERS.filter(({ layer }) => pyramid[layer].length);
  const loose = pyramid.unspecified;
  const shade = SHADES[family as keyof typeof SHADES] ?? "#c2b6d2";
  const liquid = (strength: number) => `color-mix(in srgb, ${shade} ${strength}%, var(--surface))`;

  return (
    <section aria-labelledby="notes-heading" className="flex flex-col gap-3">
      <div>
        <h2 id="notes-heading" className="font-display text-2xl font-semibold tracking-tight">
          Notes
        </h2>
        {layers.length > 0 && (
          <p className="text-muted text-sm">From the first spray to hours later.</p>
        )}
      </div>
      {layers.length > 0 && (
        <div className="mx-auto w-full max-w-sm">
          {/* The cap and neck of the vial. */}
          <div aria-hidden="true" className="mx-auto h-4 w-20 rounded-t-md bg-foreground" />
          <div aria-hidden="true" className="border-muted mx-auto h-3 w-14 border-x-[1.5px]" />
          <div className="border-muted overflow-hidden rounded-t-2xl rounded-b-[2.5rem] border-[1.5px]">
            {layers.map(({ layer, title, strength }) => (
              <div key={layer} className="px-5 py-4" style={{ background: liquid(strength) }}>
                <h3 className="mb-1 text-sm font-medium">{title}</h3>
                <NoteList notes={pyramid[layer]} />
              </div>
            ))}
          </div>
        </div>
      )}
      {loose.length > 0 && (
        <div>
          <h3 className="text-muted mb-1 text-sm font-medium">
            {layers.length > 0 ? "Other notes" : "Listed without a pyramid"}
          </h3>
          <NoteList notes={loose} />
        </div>
      )}
      {layers.length === 0 && loose.length === 0 && <p>No notes are listed for this perfume.</p>}
    </section>
  );
}
