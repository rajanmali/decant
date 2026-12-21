import Link from "next/link";
import { notFound } from "next/navigation";
import LogWear from "@/components/LogWear";
import MyCollection from "@/components/MyCollection";
import NotesPyramid from "@/components/NotesPyramid";
import OwnActions from "@/components/OwnActions";
import { currentUser, getMyDetails, getPerfume } from "@/lib/api";
import { concentrationLabel } from "@/lib/search";

const list = (values: string[]) => new Intl.ListFormat("en-AU").format(values);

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

  const facts = [
    [
      "Scent family",
      secondary ? `${perfume.wheel_family}, leaning ${secondary}` : perfume.wheel_family,
    ],
    ["Seasons", list(perfume.seasons)],
    ["Time of day", list(perfume.times_of_day)],
  ].filter(([, value]) => value);

  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="font-display font-semibold tracking-tight text-4xl wrap-break-word">
          {perfume.name}
        </h1>
        <p className="text-lg">
          {perfume.house}
          {perfume.house_country && <span className="text-muted"> · {perfume.house_country}</span>}
        </p>
        {release.length > 0 && <p className="text-muted text-sm">{release.join(" · ")}</p>}
      </header>

      {perfume.mine && (
        <div className="flex flex-col gap-1">
          <p className="text-muted text-sm">Added by you. Only you can see it.</p>
          <OwnActions id={perfume.id} />
        </div>
      )}

      {saved ? (
        // In the demo the saved choices still show, with every control switched off.
        <fieldset
          disabled={readOnly}
          className="flex min-w-0 flex-col gap-6 [&:disabled_button]:opacity-60"
        >
          <LogWear id={perfume.id} logHref={`/${user?.username}/wear-log`} />
          <MyCollection id={perfume.id} saved={saved} />
        </fieldset>
      ) : (
        <p>
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>{" "}
          to add this to your collection.
        </p>
      )}

      {perfume.description && (
        <p className="font-reading text-lg leading-relaxed">{perfume.description}</p>
      )}

      <dl className="border-line grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y py-4 text-sm">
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
