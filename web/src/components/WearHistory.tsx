import Link from "next/link";
import RemoveWear from "@/components/RemoveWear";
import { getWears, isDemo, type Wear } from "@/lib/api";
import { formatDay } from "@/lib/dates";
import { OCCASION_LABELS } from "@/lib/lists";

function Entry({ entry, readOnly }: { entry: Wear; readOnly: boolean }) {
  const { perfume, occasion, note } = entry;
  const details = [perfume.house, occasion && OCCASION_LABELS[occasion]].filter(Boolean);

  return (
    <li className="border-line flex flex-col items-start border-b py-3">
      <Link
        href={`/perfumes/${perfume.id}`}
        className="font-display font-semibold tracking-tight text-lg wrap-anywhere underline"
      >
        {perfume.name}
      </Link>
      <p className="text-muted text-sm">{details.join(" · ")}</p>
      {note && <p className="text-sm wrap-anywhere whitespace-pre-line">{note}</p>}
      {!readOnly && (
        <RemoveWear id={entry.id} name={`${perfume.name}, ${formatDay(entry.worn_on)}`} />
      )}
    </li>
  );
}

export default async function WearHistory({ page }: { page: number }) {
  const wears = await getWears(page);

  if (!wears) {
    return (
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to see your wear log.
      </p>
    );
  }

  const { items, total, page_size } = wears;
  const readOnly = await isDemo();
  const pages = Math.ceil(total / page_size);

  if (total === 0) {
    return (
      <p role="status">
        Nothing logged yet. Open a perfume and tap “Wore today”.{" "}
        <Link href="/" className="underline">
          Search for one
        </Link>
      </p>
    );
  }

  // The entries arrive newest first, so each day's are next to each other.
  const days = new Map<string, Wear[]>();
  for (const entry of items) days.set(entry.worn_on, [...(days.get(entry.worn_on) ?? []), entry]);

  return (
    <>
      {[...days].map(([day, entries]) => (
        <section key={day}>
          <h2 className="border-line border-b pb-1 text-sm font-semibold">{formatDay(day)}</h2>
          <ul>
            {entries.map((entry) => (
              <Entry key={entry.id} entry={entry} readOnly={readOnly} />
            ))}
          </ul>
        </section>
      ))}
      {/* A page can be left empty by removing its last entry, so keep the way back. */}
      {(pages > 1 || page > 1) && (
        <nav aria-label="Log pages" className="flex justify-between gap-4 py-4">
          {page > 1 ? (
            <Link href={`/wears?page=${Math.min(page - 1, pages)}`} className="py-2 underline">
              Newer
            </Link>
          ) : (
            <span />
          )}
          {page < pages && (
            <Link href={`/wears?page=${page + 1}`} className="py-2 underline">
              Older
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
