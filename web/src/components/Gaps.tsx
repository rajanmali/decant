import type { MyGaps } from "@/lib/api";

function Group({ title, items }: { title: string; items: MyGaps["seasons"] }) {
  const empty = items.filter((item) => item.count === 0).map((item) => item.name);
  return (
    <div>
      <h3 className="mb-1 font-medium">{title}</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {items.map(({ name, count }) => (
          <li key={name} className="flex justify-between capitalize">
            <span>{name}</span>
            <span className="tabular-nums">{count === 0 ? "Nothing yet" : count}</span>
          </li>
        ))}
      </ul>
      {empty.length > 0 && (
        <p className="text-muted mt-1 text-sm">Nothing for {empty.join(", ")}.</p>
      )}
    </div>
  );
}

// What the perfumes you own cover. Wishlist, liked and tried perfumes are not counted.
export default function Gaps({ owned, seasons, occasions }: MyGaps) {
  return (
    <section aria-labelledby="gaps" className="flex flex-col gap-3">
      <h2 id="gaps" className="font-display font-semibold tracking-tight text-xl">
        Gaps in what you own
      </h2>
      {owned === 0 ? (
        <p className="text-sm">Add perfumes to Owned and the gaps will show here.</p>
      ) : (
        <>
          <Group title="Seasons" items={seasons} />
          <Group title="Occasions" items={occasions} />
          <p className="text-muted text-sm">
            Seasons come from the catalogue, so a perfume you added yourself has none until the data
            says so. Occasions are the ones you tag.
          </p>
        </>
      )}
    </section>
  );
}
