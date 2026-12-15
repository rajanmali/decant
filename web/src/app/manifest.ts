import type { MetadataRoute } from "next";

// What a phone reads when you add Decant to the home screen. The colours are the ones in
// globals.css. The icons are drawn by scripts/make-icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Decant",
    short_name: "Decant",
    description: "Track the fragrances you own and want, and see your taste on a scent wheel.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8f3e8",
    theme_color: "#f8f3e8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
