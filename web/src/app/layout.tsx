import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Suspense } from "react";
import AccountNav from "@/components/AccountNav";
import DemoNotice from "@/components/DemoNotice";
import RingMark from "@/components/RingMark";
import TabBar from "@/components/TabBar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import "./globals.css";

const bricolage = localFont({
  src: "./fonts/BricolageGrotesque-latin.woff2",
  weight: "400 700",
  variable: "--font-bricolage",
  // Text is drawn at once in a fallback of the same size, and the font swaps in when it arrives.
  // Preloading it would put it ahead of the first paint on a slow connection.
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

// Every address in the tags is made absolute from metadataBase. Pages that share well set their
// own tags with shareTags() in lib/site.ts.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${SITE_NAME} · ${TAGLINE}`,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_AU",
    title: `${SITE_NAME} · ${TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

// Colours the phone's browser bar to match the page.
export const viewport: Viewport = { themeColor: "#e9efee", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex min-h-14 w-full max-w-xl md:max-w-2xl items-center gap-3 px-4 pt-2 text-sm">
          <Link
            href="/"
            className="font-display flex shrink-0 items-center gap-2 rounded-md py-2 text-lg font-semibold tracking-tight"
          >
            <RingMark size={26} />
            Decant
          </Link>
          {/* Who is signed in depends on the request, so it streams in after the page. */}
          <Suspense>
            <AccountNav />
          </Suspense>
        </header>
        {children}
        {/* The dataset's licence requires this credit. */}
        <footer className="text-muted mx-auto w-full max-w-xl md:max-w-2xl px-4 py-6 text-xs">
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
        {/* Both stream in after the page and sit over the bottom edge, so they push nothing down. */}
        <div data-bottom-bars className="sticky bottom-0 z-10">
          <Suspense>
            <DemoNotice />
          </Suspense>
          <Suspense>
            <TabBar />
          </Suspense>
        </div>
      </body>
    </html>
  );
}
