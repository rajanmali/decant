import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Decant",
  description: "Track the fragrances you own and want, and see your taste on a scent wheel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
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
        </footer>
      </body>
    </html>
  );
}
