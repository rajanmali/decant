import type { MyWheel } from "@/lib/api";
import { SHADES } from "@/lib/wheel";

// How many of the perfumes shown are in each family, most first. Families tied on a count
// stay in ring order. The name and number are written, so the bar is never the only cue.
export default function FamilyBreakdown({ families, items }: MyWheel) {
  const counts = families
    .map((family) => ({ family, count: items.filter((item) => item.family === family).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  if (counts.length === 0) return null;
  const most = counts[0].count;

  return (
    <section aria-labelledby="breakdown">
      <h2 id="breakdown" className="mb-2 font-display font-semibold tracking-tight text-xl">
        Family breakdown
      </h2>
      <ul className="flex flex-col gap-1.5 text-sm">
        {counts.map(({ family, count }) => (
          <li key={family} className="grid grid-cols-[6.5rem_1fr_1.5rem] items-center gap-2">
            <span>{family}</span>
            <span aria-hidden="true" className="border-line border-l">
              <span
                className="border-muted/40 block h-3 rounded-r border border-l-0"
                style={{ width: `${(count / most) * 100}%`, background: SHADES[family] }}
              />
            </span>
            <span className="text-right tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
