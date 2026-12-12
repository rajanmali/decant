"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start gap-4 px-4 py-8">
      <h1 className="font-serif text-3xl">Something went wrong</h1>
      <p>The catalogue could not be reached. Please try again.</p>
      <button onClick={retry} className="bg-foreground text-background rounded-md px-4 py-2">
        Try again
      </button>
    </main>
  );
}
