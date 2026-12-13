import Link from "next/link";
import WoreToday from "@/components/WoreToday";
import { type CollectionItem, getCollection, isDemo, type ListName } from "@/lib/api";
import { FORMAT_LABELS, LIST_LABELS, OCCASION_LABELS, stars } from "@/lib/lists";

type ItemProps = { item: CollectionItem; list: ListName; readOnly: boolean };

function Item({ item, list, readOnly }: ItemProps) {
  const { perfume, format, rating, occasions } = item;
  const details = [
    perfume.house,
    list === "owned" && format && FORMAT_LABELS[format],
    perfume.mine && "Added by you",
    occasions.map((occasion) => OCCASION_LABELS[occasion]).join(", "),
  ].filter(Boolean);

  return (
    <li className="border-line border-b">
      <Link href={`/perfumes/${perfume.id}`} className="group flex justify-between gap-3 py-3">
        <div className="min-w-0">
          <h2 className="font-serif text-lg wrap-break-word group-hover:underline">
            {perfume.name}
          </h2>
          <p className="text-muted text-sm">{details.join(" · ")}</p>
        </div>
        {rating && (
          <span role="img" aria-label={`Rated ${rating} out of 5`} className="shrink-0">
            {stars(rating)}
          </span>
        )}
      </Link>
      {list === "owned" && !readOnly && (
        <div className="pb-3">
          <WoreToday id={perfume.id} name={perfume.name} />
        </div>
      )}
    </li>
  );
}

// One list at a time, chosen by the address, so back and reload keep your place.
export default async function Collection({ list }: { list: ListName }) {
  const items = await getCollection();

  if (!items) {
    return (
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to see your collection.
      </p>
    );
  }

  const shown = items.filter((item) => item.lists.includes(list));
  const readOnly = await isDemo();

  return (
    <>
      <nav aria-label="Your lists" className="border-line flex justify-between border-b text-sm">
        {(Object.keys(LIST_LABELS) as ListName[]).map((name) => (
          <Link
            key={name}
            href={`/collection?list=${name}`}
            aria-current={name === list ? "page" : undefined}
            className="aria-[current=page]:border-foreground border-b-2 border-transparent py-2 aria-[current=page]:font-semibold"
          >
            {LIST_LABELS[name]} {items.filter((item) => item.lists.includes(name)).length}
          </Link>
        ))}
      </nav>
      {shown.length > 0 ? (
        <ul>
          {shown.map((item) => (
            <Item key={item.perfume.id} item={item} list={list} readOnly={readOnly} />
          ))}
        </ul>
      ) : (
        <p role="status">
          Nothing on this list yet.{" "}
          <Link href="/" className="underline">
            Search for a perfume
          </Link>{" "}
          to add one.
        </p>
      )}
    </>
  );
}
