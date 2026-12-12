import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Decant",
  description: "Track the fragrances you own and want, and see your taste on a scent wheel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
