import Form from "next/form";
import SearchButton from "./SearchButton";

// A GET form: it puts ?q= in the address, and still works without JavaScript.
export default function SearchForm({ q = "" }: { q?: string }) {
  return (
    <Form action="/" role="search" className="flex flex-col gap-2">
      <label htmlFor="q" className="text-sm font-medium">
        Search by perfume or house
      </label>
      <div className="flex gap-2">
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          autoComplete="off"
          className="border-muted min-w-0 flex-1 rounded-xl border bg-surface px-3 py-2 text-base"
        />
        <SearchButton />
      </div>
    </Form>
  );
}
