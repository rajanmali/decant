"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col items-start gap-4 px-4 py-8">
      <h1 className="font-display font-semibold tracking-tight text-3xl">Something went wrong</h1>
      <p>The catalogue could not be reached. Please try again.</p>
      <button
        onClick={retry}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium"
      >
        Try again
      </button>
    </main>
  );
}
