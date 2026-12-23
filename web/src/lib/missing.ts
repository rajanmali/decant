// Addresses that can never be a page. They are answered with 404 before any page renders,
// because once a page starts to stream its status is already 200.
//
// A username that merely does not exist (/nobody, /nobody/wheel) deliberately stays 200. Pages
// under /<username> are owner-only, so answering 404 only for names that do not exist would
// let anyone find out which usernames exist. Do not "fix" this. (See SECURITY.md.)

// The same rule as the API's USERNAME_PATTERN.
const USERNAME = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
// The same rule as getPerfume in api.ts.
export const PERFUME_ID = /^[1-9]\d{0,9}$/;

// First parts of an address that are real, though they are not usernames: the routes of the
// app and the files it serves itself.
const OWN = new Set([
  "_next",
  "api",
  "apple-icon.png",
  "email-ring.png",
  "favicon.ico",
  "icon.svg",
  "icons",
  "manifest.webmanifest",
  "opengraph-image.png",
  "robots.txt",
  "twitter-image.png",
]);

export function cannotExist(pathname: string): boolean {
  const [first = "", second] = pathname.split("/").slice(1);
  if (first === "perfumes")
    return second !== undefined && second !== "" && !PERFUME_ID.test(second);
  if (first === "" || OWN.has(first)) return false;
  // Other routes (/add, /demo, /sign-in ...) are valid usernames in shape, so they pass.
  return !USERNAME.test(first);
}
