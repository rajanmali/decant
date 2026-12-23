// Server-side calls to the FastAPI app. Types come from its OpenAPI schema.
import { cookies, headers } from "next/headers";
import type { components } from "./api-types";

export type SearchResults = components["schemas"]["SearchResults"];
export type PerfumeSummary = components["schemas"]["PerfumeSummary"];
export type PerfumeDetail = components["schemas"]["PerfumeDetail"];
export type Pyramid = components["schemas"]["Pyramid"];
export type User = components["schemas"]["UserOut"];
export type CollectionItem = components["schemas"]["CollectionItem"];
export type MyDetails = components["schemas"]["MyDetails"];
export type Wear = components["schemas"]["Wear"];
export type MyWheel = components["schemas"]["MyWheel"];
export type MyGaps = components["schemas"]["MyGaps"];
export type MyRecommendations = components["schemas"]["MyRecommendations"];
export type WheelItem = components["schemas"]["WheelItem"];
export type Wears = components["schemas"]["Wears"];
export type WearIn = components["schemas"]["WearIn"];
export type ListName = MyDetails["lists"][number];
export type Format = NonNullable<MyDetails["format"]>;
export type Occasion = MyDetails["occasions"][number];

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

// null means this visitor has searched too often for now.
export async function searchPerfumes(q: string, page: number): Promise<SearchResults | null> {
  const query = new URLSearchParams({ q, page: String(page) });
  const init = new Headers((await asVisitor()).headers);
  // The API limits searches per visitor. Without their address, every page rendered here
  // would count against one shared allowance.
  const forwardedFor = (await headers()).get("x-forwarded-for");
  if (forwardedFor) init.set("x-forwarded-for", forwardedFor);
  const response = await fetch(`${API_URL}/api/perfumes?${query}`, { headers: init });
  if (response.status === 429) return null;
  // A refused query (400 or 422) is not an outage: there is simply nothing to show for it.
  if (response.status === 400 || response.status === 422) {
    return { items: [], total: 0, page, page_size: 20 };
  }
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

// What the signed-in user has saved about a perfume. null when signed out.
export async function getMyDetails(id: number): Promise<MyDetails | null> {
  const response = await fetch(`${API_URL}/api/my/perfumes/${id}/details`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Loading your details failed with status ${response.status}`);
  return response.json();
}

// Everything on the user's lists. null when signed out.
export async function getCollection(): Promise<CollectionItem[] | null> {
  const response = await fetch(`${API_URL}/api/my/lists`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok)
    throw new Error(`Loading your collection failed with status ${response.status}`);
  return (await response.json()).items;
}

// Where each listed perfume sits on the wheel. null when signed out.
export async function getWheel(): Promise<MyWheel | null> {
  const response = await fetch(`${API_URL}/api/my/wheel`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Loading your wheel failed with status ${response.status}`);
  return response.json();
}

// How many owned perfumes suit each season and occasion. null when signed out.
export async function getGaps(): Promise<MyGaps | null> {
  const response = await fetch(`${API_URL}/api/my/gaps`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Loading your gaps failed with status ${response.status}`);
  return response.json();
}

// Perfumes that share notes with what the user owns or likes. null when signed out.
export async function getRecommendations(): Promise<MyRecommendations | null> {
  const response = await fetch(`${API_URL}/api/my/recommendations`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Loading your picks failed with status ${response.status}`);
  return response.json();
}

// What the user has worn, newest first. null when signed out.
export async function getWears(page: number): Promise<Wears | null> {
  const response = await fetch(`${API_URL}/api/my/wears?page=${page}`, await asVisitor());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Loading your wear log failed with status ${response.status}`);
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

// The demo account is read only, so pages leave out what would change it.
export const isDemo = async () => (await currentUser())?.is_demo === true;
