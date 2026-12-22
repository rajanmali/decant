// What is said about Decant when a link to it is shared, and what search engines may read.
import type { Metadata } from "next";
import type { PerfumeDetail } from "./api";

// The real address is the default, so a build with no setting still writes correct tags.
// Set SITE_URL to try the tags on another address.
export const SITE_URL = process.env.SITE_URL ?? "https://decant.rajanmali.com";

export const SITE_NAME = "Decant";
export const TAGLINE = "Your fragrance collection and scent wheel";
export const SITE_DESCRIPTION =
  "Search 1,479 perfumes, keep lists of what you own and want, log what you wear, and see your taste on a scent wheel.";

// The pictures drawn by scripts/make-share-image.mjs. Named here because a page that sets its own
// openGraph or twitter tags no longer gets the ones Next.js adds for the files.
const IMAGE_ALT = `${SITE_NAME}: ${TAGLINE.toLowerCase()}, with the ring of 14 scent families.`;
const OPEN_GRAPH_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: IMAGE_ALT };
const TWITTER_IMAGE = { url: "/twitter-image.png", width: 1200, height: 630, alt: IMAGE_ALT };

type Share = { title: string; description: string; path: string };

// A page that sets its own openGraph replaces the whole layout one, so each page gives the
// complete set.
export function shareTags({ title, description, path }: Share): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_AU",
      title,
      description,
      url: path,
      images: [OPEN_GRAPH_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [TWITTER_IMAGE] },
  };
}

const MAX_DESCRIPTION = 200;

// One line for a link preview: who made it, its family and its notes. Only what the catalogue
// holds, with no invented tiers: a perfume without top, heart and base lists its notes together.
export function perfumeDescription(perfume: PerfumeDetail): string {
  const { top, heart, base, unspecified } = perfume.pyramid;
  const names = (notes: { name: string }[]) => notes.map((note) => note.name).join(", ");
  const parts = [`${perfume.wheel_family} fragrance by ${perfume.house}.`];
  const tiers = [
    ["Top", top],
    ["Heart", heart],
    ["Base", base],
  ] as const;
  const tiered = tiers.filter(([, notes]) => notes.length > 0);
  if (tiered.length > 0) {
    for (const [label, notes] of tiered) parts.push(`${label}: ${names(notes)}.`);
  } else if (unspecified.length > 0) {
    parts.push(`Notes: ${names(unspecified)}.`);
  }
  const text = parts.join(" ");
  if (text.length <= MAX_DESCRIPTION) return text;
  return `${text.slice(0, MAX_DESCRIPTION - 1).trimEnd()}…`;
}
