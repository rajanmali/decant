import { describe, expect, it } from "vitest";
import type { PerfumeDetail } from "./api";
import { perfumeDescription, shareTags } from "./site";

const note = (name: string) => ({ name, material_family: null });

function perfume(pyramid: Partial<PerfumeDetail["pyramid"]>): PerfumeDetail {
  return {
    id: 6,
    name: "Santal 33",
    house: "Le Labo",
    year: 2011,
    concentration: null,
    wheel_family: "Woods",
    mine: false,
    house_country: null,
    wheel_secondary_family: null,
    seasons: [],
    times_of_day: [],
    description: null,
    pyramid: { top: [], heart: [], base: [], unspecified: [], ...pyramid },
  };
}

describe("perfumeDescription", () => {
  it("names the family, the house and each tier", () => {
    const text = perfumeDescription(
      perfume({
        top: [note("Cardamom")],
        heart: [note("Iris"), note("Violet")],
        base: [note("Cedar")],
      }),
    );
    expect(text).toBe(
      "Woods fragrance by Le Labo. Top: Cardamom. Heart: Iris, Violet. Base: Cedar.",
    );
  });

  it("lists notes together rather than inventing tiers", () => {
    const text = perfumeDescription(perfume({ unspecified: [note("Sandalwood"), note("Cedar")] }));
    expect(text).toBe("Woods fragrance by Le Labo. Notes: Sandalwood, Cedar.");
    expect(text).not.toContain("Top:");
  });

  it("still reads well with no notes", () => {
    expect(perfumeDescription(perfume({}))).toBe("Woods fragrance by Le Labo.");
  });

  it("stays short enough for a preview", () => {
    const many = Array.from({ length: 60 }, (_, index) => note(`Note number ${index}`));
    const text = perfumeDescription(perfume({ top: many }));
    expect(text.length).toBeLessThanOrEqual(200);
    expect(text.endsWith("…")).toBe(true);
  });
});

describe("shareTags", () => {
  it("gives the complete set a page needs, with a relative address", () => {
    const tags = shareTags({ title: "A", description: "B", path: "/demo" });
    expect(tags.openGraph).toMatchObject({
      title: "A",
      description: "B",
      url: "/demo",
      siteName: "Decant",
    });
    expect(tags.twitter).toMatchObject({ card: "summary_large_image", title: "A" });
    expect(tags.openGraph).toMatchObject({
      images: [{ url: "/opengraph-image.png", width: 1200 }],
    });
    expect(tags.twitter).toMatchObject({ images: [{ url: "/twitter-image.png" }] });
    expect(tags.alternates).toEqual({ canonical: "/demo" });
  });
});
