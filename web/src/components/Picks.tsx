import Link from "next/link";
import { getRecommendations } from "@/lib/api";

const SHOWN_NOTES = 4;

// Perfumes you have not listed that share notes with the ones you own or like.
export default async function Picks() {
  const picks = await getRecommendations();
  if (!picks || picks.items.length === 0) return null;

  return (
    <section
      aria-labelledby="picks"
      className="bg-surface border-line mt-6 overflow-hidden rounded-3xl border"
    >
      {/* A tinted header, so the title and its explanation are not mistaken for a row. */}
      <header className="border-line flex flex-col gap-1 border-b bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))] px-5 py-4">
        <h2 id="picks" className="font-display text-2xl font-semibold tracking-tight">
          You might like
        </h2>
        <p className="text-muted text-sm">
          Picked by the notes they share with the {picks.based_on}{" "}
          {picks.based_on === 1 ? "perfume" : "perfumes"} you own or like. Rarer notes count for
          more.
        </p>
      </header>
      <ul className="px-5 pb-1">
        {picks.items.map(({ perfume, shared_notes }) => (
          <li key={perfume.id} className="border-line border-b last:border-b-0">
            <Link href={`/perfumes/${perfume.id}`} className="group block py-3">
              <h3 className="font-display font-semibold tracking-tight text-lg wrap-break-word group-hover:underline">
                {perfume.name}
              </h3>
              <p className="text-muted text-sm">
                {perfume.house} · Shares{" "}
                {shared_notes.slice(0, SHOWN_NOTES).join(", ").toLowerCase()}
                {shared_notes.length > SHOWN_NOTES &&
                  ` and ${shared_notes.length - SHOWN_NOTES} more`}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
