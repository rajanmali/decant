import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The catalogue and the demo are open. The API, sign-in and the forms are not worth indexing.
// A person's own pages (/<username>/...) carry a noindex tag instead, because a crawler has to
// be allowed in to read it. Perfumes a user adds are private, so no list of perfumes is published.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/sign-in",
        "/add",
        "/collection",
        "/wears",
        "/profile",
        "/perfumes/*/edit",
      ],
    },
    host: SITE_URL,
  };
}
