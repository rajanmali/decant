import Link from "next/link";
import FormatMark from "@/components/FormatMark";
import ListTabs from "@/components/ListTabs";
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
        <div className="flex min-w-0 gap-3">
          {list === "owned" && format && (
            <span className="mt-1.5 w-4 shrink-0">
              <FormatMark format={format} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="font-display font-semibold tracking-tight text-lg wrap-break-word group-hover:underline">
              {perfume.name}
            </h2>
            <p className="text-muted text-sm">{details.join(" · ")}</p>
          </div>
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
      <ListTabs
        active={list}
        counts={
          Object.fromEntries(
            (Object.keys(LIST_LABELS) as ListName[]).map((name) => [
              name,
              items.filter((item) => item.lists.includes(name)).length,
            ]),
          ) as Record<ListName, number>
        }
      />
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
