// Server-side calls to the FastAPI app. Types come from its OpenAPI schema.
import { cookies } from "next/headers";
import type { components } from "./api-types";

export type SearchResults = components["schemas"]["SearchResults"];
export type PerfumeSummary = components["schemas"]["PerfumeSummary"];
export type PerfumeDetail = components["schemas"]["PerfumeDetail"];
export type Pyramid = components["schemas"]["Pyramid"];
export type User = components["schemas"]["UserOut"];

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export const SESSION_COOKIE = "decant_session";

// Server components call the API directly, so the visitor's cookie is passed on by hand.
const cookieHeader = (session: string) => ({
  cookie: `${SESSION_COOKIE}=${encodeURIComponent(session)}`,
});

// For routes anyone can call, which show a signed-in visitor their own perfumes too.
async function asVisitor(): Promise<RequestInit> {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  return session ? { headers: cookieHeader(session) } : {};
}

export async function searchPerfumes(q: string, page: number): Promise<SearchResults> {
  const query = new URLSearchParams({ q, page: String(page) });
  const response = await fetch(`${API_URL}/api/perfumes?${query}`, await asVisitor());
  if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
  return response.json();
}

// null means there is no such perfume.
export async function getPerfume(id: string): Promise<PerfumeDetail | null> {
  // The id comes from the address bar, so check it before putting it in a URL.
  if (!/^[1-9]\d{0,9}$/.test(id)) return null;
  const response = await fetch(`${API_URL}/api/perfumes/${id}`, await asVisitor());
  if (response.status === 404 || response.status === 422) return null;
  if (!response.ok) throw new Error(`Loading the perfume failed with status ${response.status}`);
  return response.json();
}

export async function getUser(session: string): Promise<User | null> {
  const response = await fetch(`${API_URL}/api/auth/me`, { headers: cookieHeader(session) });
  return response.ok ? response.json() : null;
}

// The signed-in user, or null. Only for server components.
export async function currentUser(): Promise<User | null> {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  return session ? getUser(session) : null;
}
