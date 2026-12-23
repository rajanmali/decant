import { NextResponse, type NextRequest } from "next/server";
import { cannotExist } from "@/lib/missing";

// Answers 404 for addresses that can never be a page, such as /sitemap.xml or /perfumes/abc.
// The path is one no route matches, so the app's not-found page answers with a 404.
export function proxy(request: NextRequest) {
  if (cannotExist(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL("/missing/page/nowhere/at/all", request.url), {
      status: 404,
    });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/).*)"] };
