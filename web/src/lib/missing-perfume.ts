import { PERFUME_ID } from "@/lib/missing";

const SESSION_COOKIE = "decant_session";

// The address of a perfume page, such as /perfumes/123, and the id in it.
export function perfumeIdOf(pathname: string): string | null {
  const parts = pathname.split("/").slice(1);
  if (parts.length === 2 && parts[0] === "perfumes" && PERFUME_ID.test(parts[1] ?? "")) {
    return parts[1] as string;
  }
  return null;
}

// True only when the API answers 404 for this perfume. The API gives the same 404 for a perfume
// that does not exist and for another user's private one, so this reveals nothing extra.
// Any other outcome (an error, a timeout, a 200) is false: an outage must never turn real
// pages into 404s, so the page itself renders and decides.
export async function isUnknownPerfume(
  id: string,
  session: string | undefined,
  apiUrl: string,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 1500,
): Promise<boolean> {
  try {
    const response = await fetchFn(`${apiUrl}/api/perfumes/${id}`, {
      // The visitor's own session, so their own private perfume is still found.
      headers: session ? { cookie: `${SESSION_COOKIE}=${encodeURIComponent(session)}` } : {},
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Only the status is needed, so do not wait for the body.
    void response.body?.cancel();
    return response.status === 404;
  } catch {
    return false;
  }
}
