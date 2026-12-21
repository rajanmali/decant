import Link from "next/link";
import { notFound } from "next/navigation";
import LogSheet from "@/components/LogSheet";
import LogWear from "@/components/LogWear";
import MyCollection from "@/components/MyCollection";
import NotesPyramid from "@/components/NotesPyramid";
import OwnActions from "@/components/OwnActions";
import { currentUser, getMyDetails, getPerfume, type MyDetails } from "@/lib/api";
import { FORMAT_LABELS, LIST_LABELS } from "@/lib/lists";
import { concentrationLabel } from "@/lib/search";
import { SHADES } from "@/lib/wheel";

const list = (values: string[]) => new Intl.ListFormat("en-AU").format(values);

// Where a perfume stands for you, in a few words.
function summarize(saved: MyDetails) {
  const parts = [
    saved.lists.map((name) => LIST_LABELS[name]).join(", "),
    saved.format && FORMAT_LABELS[saved.format],
    saved.rating && `${saved.rating} out of 5`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Not on your lists yet";
}

export default async function PerfumeDetails({ id }: { id: string }) {
  const perfume = await getPerfume(id);
  if (!perfume) notFound();
  const saved = await getMyDetails(perfume.id);
  const user = await currentUser();
  const readOnly = user?.is_demo === true;

  const release = [
    perfume.concentration && concentrationLabel(perfume.concentration),
    perfume.year,
  ].filter(Boolean);
  const secondary = perfume.wheel_secondary_family;
  // The family's colour, used in a few quiet places: the top band, the family badge, the rule
  // by the description and the lines around the facts. Everything is still readable without it.
  const shade = SHADES[perfume.wheel_family as keyof typeof SHADES] ?? "#c2b6d2";

  const facts = [
    [
      "Scent family",
      secondary ? `${perfume.wheel_family}, leaning ${secondary}` : perfume.wheel_family,
    ],
    ["Seasons", list(perfume.seasons)],
    ["Time of day", list(perfume.times_of_day)],
  ].filter(([, value]) => value);

  return (
    <article
      className={`flex flex-col gap-6 ${saved ? "pb-14" : ""}`}
      style={{ "--family": shade } as React.CSSProperties}
    >
      <header className="rounded-3xl bg-[color-mix(in_srgb,var(--family)_30%,var(--surface))] px-5 py-5">
        <h1 className="font-display font-semibold tracking-tight text-4xl wrap-break-word">
          {perfume.name}
        </h1>
        <p className="text-lg">
          {perfume.house}
          {perfume.house_country && <span className="text-muted"> · {perfume.house_country}</span>}
        </p>
        {release.length > 0 && <p className="text-muted text-sm">{release.join(" · ")}</p>}
        <p className="mt-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-sm font-medium"
            style={{ background: shade }}
          >
            {perfume.wheel_family}
          </span>
        </p>
      </header>

      {perfume.mine && (
        <div className="flex flex-col gap-1">
          <p className="text-muted text-sm">Added by you. Only you can see it.</p>
          <OwnActions id={perfume.id} />
        </div>
      )}

      {saved ? (
        // In the demo the saved choices still show, with every control switched off.
        <LogSheet summary={summarize(saved)} readOnly={readOnly}>
          <fieldset
            disabled={readOnly}
            className="flex min-w-0 flex-col gap-6 [&:disabled_button]:opacity-60"
          >
            <LogWear id={perfume.id} logHref={`/${user?.username}/wear-log`} />
            <MyCollection id={perfume.id} saved={saved} />
          </fieldset>
        </LogSheet>
      ) : (
        <p>
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>{" "}
          to add this to your collection.
        </p>
      )}

      {perfume.description && (
        <p className="font-reading border-l-4 border-(--family) pl-4 text-lg leading-relaxed">
          {perfume.description}
        </p>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y border-[color-mix(in_srgb,var(--family)_60%,var(--line))] py-4 text-sm">
        {facts.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <NotesPyramid pyramid={perfume.pyramid} family={perfume.wheel_family} />
    </article>
  );
}
