import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Results from "@/components/Results";
import RingMark from "@/components/RingMark";
import SearchForm from "@/components/SearchForm";
import { ResultsSkeleton } from "@/components/Skeleton";
import { parseSearch, searchHref, withoutControls } from "@/lib/search";
import { SITE_DESCRIPTION, SITE_NAME, TAGLINE, shareTags } from "@/lib/site";

export const metadata: Metadata = shareTags({
  title: `${SITE_NAME} · ${TAGLINE}`,
  description: SITE_DESCRIPTION,
  path: "/",
});

// Reading the address happens inside Suspense, so the heading can be served immediately.
async function Search({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const { q, page } = parseSearch(params);
  // Put the cleaned text in the address too, so the address and the box agree.
  const raw = [params.q].flat()[0] ?? "";
  if (withoutControls(raw) !== raw) redirect(searchHref(q, page));

  return (
    <>
      {/* The form follows the address itself, so it is not given a key: that would reset the
          box, and lose your place in it, every time the list updates as you type. */}
      <SearchForm q={q} />
      {/* A new key shows the loading message again for each new search. */}
      <Suspense key={`${q}|${page}`} fallback={<ResultsSkeleton />}>
        <Results q={q} page={page} />
      </Suspense>
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      {/* The screen's edge crops the ring, and it hangs over the gap below, so it adds no height. */}
      <div className="relative -mx-4 -mt-2 h-28 overflow-x-clip px-4">
        <h1 className="font-display max-w-[55%] pt-3 text-4xl leading-[1.05] font-semibold tracking-tight">
          Find a perfume
        </h1>
        <div className="absolute top-0 -right-14">
          <RingMark size={156} draw />
        </div>
      </div>
      <Suspense fallback={<SearchForm />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
