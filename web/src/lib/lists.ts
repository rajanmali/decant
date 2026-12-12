import type { Format, ListName } from "./api";

export const LIST_LABELS: Record<ListName, string> = {
  owned: "Owned",
  wishlist: "Wishlist",
  liked: "Liked",
  tried: "Tried",
};

export const FORMAT_LABELS: Record<Format, string> = {
  bottle: "Bottle",
  decant: "Decant",
  sample: "Sample",
};

export const stars = (rating: number) => "★".repeat(rating) + "☆".repeat(5 - rating);
