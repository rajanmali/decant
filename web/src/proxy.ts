import { NextResponse, type NextRequest } from "next/server";
import { cannotExist } from "@/lib/missing";
import { isUnknownPerfume, perfumeIdOf } from "@/lib/missing-perfume";

const NOWHERE = "/missing/page/nowhere/at/all";

// Answers 404 for addresses that can never be a page (/sitemap.xml, /perfumes/abc) and for
// perfumes the API does not know. The status has to be chosen before the page streams.
// The path is one no route matches, so the app's not-found page answers with a 404.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let missing = cannotExist(pathname);
  const id = perfumeIdOf(pathname);
  if (!missing && id) {
    const session = request.cookies.get("decant_session")?.value;
    missing = await isUnknownPerfume(id, session, process.env.API_URL ?? "http://localhost:8000");
  }
  if (missing) return NextResponse.rewrite(new URL(NOWHERE, request.url), { status: 404 });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/).*)"] };
