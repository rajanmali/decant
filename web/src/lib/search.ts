// Turning what is in the address bar into values the API will accept.
type Param = string | string[] | undefined;

const first = (value: Param) => (Array.isArray(value) ? value[0] : value) ?? "";

export function parseSearch(params: { q?: Param; page?: Param }) {
  const q = first(params.q).trim().slice(0, 100);
  const page = Number(first(params.page));
  return { q, page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1 };
}

export function searchHref(q: string, page: number) {
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (page > 1) query.set("page", String(page));
  return query.size ? `/?${query}` : "/";
}

// "eau-de-parfum" -> "Eau de Parfum"
export function concentrationLabel(slug: string) {
  return slug
    .split("-")
    .map((word) => (word === "de" ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}
