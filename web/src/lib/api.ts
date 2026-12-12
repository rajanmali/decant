// Server-side calls to the FastAPI app. Types come from its OpenAPI schema.
import type { components } from "./api-types";

export type SearchResults = components["schemas"]["SearchResults"];
export type PerfumeSummary = components["schemas"]["PerfumeSummary"];
export type PerfumeDetail = components["schemas"]["PerfumeDetail"];
export type Pyramid = components["schemas"]["Pyramid"];
export type User = components["schemas"]["UserOut"];

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export async function searchPerfumes(q: string, page: number): Promise<SearchResults> {
  const query = new URLSearchParams({ q, page: String(page) });
  const response = await fetch(`${API_URL}/api/perfumes?${query}`);
  if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
  return response.json();
}

// null means there is no such perfume.
export async function getPerfume(id: string): Promise<PerfumeDetail | null> {
  // The id comes from the address bar, so check it before putting it in a URL.
  if (!/^[1-9]\d{0,9}$/.test(id)) return null;
  const response = await fetch(`${API_URL}/api/perfumes/${id}`);
  if (response.status === 404 || response.status === 422) return null;
  if (!response.ok) throw new Error(`Loading the perfume failed with status ${response.status}`);
  return response.json();
}

// Server components call the API directly, so the visitor's cookie is passed on by hand.
export async function getUser(session: string): Promise<User | null> {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: { cookie: `decant_session=${encodeURIComponent(session)}` },
  });
  return response.ok ? response.json() : null;
}
