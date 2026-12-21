import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col items-start gap-4 px-4 py-8">
      <h1 className="font-display font-semibold tracking-tight text-3xl">Perfume not found</h1>
      <p>It may have been removed, or the address is wrong.</p>
      <Link href="/" className="underline">
        Search the catalogue
      </Link>
    </main>
  );
}
