// Server-side calls to the FastAPI app. Types come from its OpenAPI schema.
import type { components } from "./api-types";

export type SearchResults = components["schemas"]["SearchResults"];
export type PerfumeSummary = components["schemas"]["PerfumeSummary"];

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export async function searchPerfumes(q: string, page: number): Promise<SearchResults> {
  const query = new URLSearchParams({ q, page: String(page) });
  const response = await fetch(`${API_URL}/api/perfumes?${query}`);
  if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
  return response.json();
}
