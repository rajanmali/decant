import Link from "next/link";
import { type PerfumeSummary, searchPerfumes } from "@/lib/api";
import { SHADES } from "@/lib/wheel";
import { concentrationLabel, searchHref } from "@/lib/search";

function Perfume({ perfume }: { perfume: PerfumeSummary }) {
  const details = [
    perfume.house,
    perfume.concentration && concentrationLabel(perfume.concentration),
    perfume.year,
    perfume.mine && "Added by you",
  ].filter(Boolean);

  return (
    <li className="border-line border-b">
      {/* The whole row is the link, so it is easy to tap. */}
      <Link href={`/perfumes/${perfume.id}`} className="group flex justify-between gap-3 py-3">
        <div className="min-w-0">
          <h2 className="font-display font-semibold tracking-tight text-lg wrap-break-word group-hover:underline">
            {perfume.name}
          </h2>
          <p className="text-muted text-sm">{details.join(" · ")}</p>
        </div>
        {/* The family in its wheel colour, and always in words too. */}
        <span
          className="shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs font-medium"
          style={{ background: SHADES[perfume.wheel_family as keyof typeof SHADES] }}
        >
          {perfume.wheel_family}
        </span>
      </Link>
    </li>
  );
}

function AddYourOwn({ label }: { label: string }) {
  return (
    <Link href="/add" className="self-start py-2 underline">
      {label}
    </Link>
  );
}

export default async function Results({ q, page }: { q: string; page: number }) {
  const results = await searchPerfumes(q, page);
  if (!results) {
    return <p role="status">Too many searches. Wait a minute, then try again.</p>;
  }
  const { items, total, page_size } = results;
  const pages = Math.ceil(total / page_size);

  if (total === 0) {
    return (
      <>
        <p role="status">
          No perfumes match “{q}”. Check the spelling, or try the house name. The catalogue does not
          include every house yet.
        </p>
        <AddYourOwn label="Add it yourself" />
      </>
    );
  }

  if (items.length === 0) {
    return (
      <p role="status">
        There is no page {page}.{" "}
        <Link href={searchHref(q, 1)} className="underline">
          Back to the first page
        </Link>
      </p>
    );
  }

  return (
    <>
      <p role="status" className="text-muted text-sm">
        {total.toLocaleString("en-AU")} {total === 1 ? "perfume" : "perfumes"}
      </p>
      <ul>
        {items.map((perfume) => (
          <Perfume key={perfume.id} perfume={perfume} />
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Result pages" className="flex items-center justify-between gap-4 py-4">
          {page > 1 ? (
            <Link href={searchHref(q, page - 1)} className="py-2 underline">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted text-sm">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={searchHref(q, page + 1)} className="py-2 underline">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
      <AddYourOwn label="Not here? Add your own perfume" />
    </>
  );
}
