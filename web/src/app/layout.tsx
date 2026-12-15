import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountNav from "@/components/AccountNav";
import DemoNotice from "@/components/DemoNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: "Decant",
  description: "Track the fragrances you own and want, and see your taste on a scent wheel.",
};

// Colours the phone's browser bar to match the page.
export const viewport: Viewport = { themeColor: "#f8f3e8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex min-h-12 w-full max-w-xl items-center justify-end gap-3 px-4 pt-2 text-sm">
          {/* Who is signed in depends on the request, so it streams in after the page. */}
          <Suspense>
            <AccountNav />
          </Suspense>
        </header>
        {children}
        {/* The dataset's licence requires this credit. */}
        <footer className="text-muted mx-auto w-full max-w-xl px-4 py-6 text-xs">
          Perfume data:{" "}
          <a href="https://www.scento.com/perfume-database" className="underline">
            Scento Perfume Database
          </a>
          , adapted, under{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">
            CC BY 4.0
          </a>
          .
          <Link href="/privacy" className="mt-2 block w-fit py-1 underline">
            Privacy
          </Link>
        </footer>
        <Suspense>
          <DemoNotice />
        </Suspense>
      </body>
    </html>
  );
}
