import { Suspense } from "react";
import Results from "@/components/Results";
import SearchForm from "@/components/SearchForm";
import { parseSearch } from "@/lib/search";

// Reading the address happens inside Suspense, so the heading can be served immediately.
async function Search({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { q, page } = parseSearch(await searchParams);

  return (
    <>
      {/* The key resets the input when the address changes, e.g. with the back button. */}
      <SearchForm key={q} q={q} />
      {/* A new key shows the loading message again for each new search. */}
      <Suspense key={`${q}|${page}`} fallback={<p role="status">Searching…</p>}>
        <Results q={q} page={page} />
      </Suspense>
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-8">
      <h1 className="font-serif text-4xl">Decant</h1>
      <Suspense fallback={<SearchForm />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
