import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { currentUser } from "@/lib/api";

// Pages at /<username>/... only ever show the signed-in user's own data, which the API takes
// from the session. This check is about the address: someone else's name gets "not found",
// exactly as a name nobody has would. Signed out, the children show their own sign-in prompt.
export default async function OwnerOnly({
  params,
  children,
}: {
  params: Promise<{ username: string }>;
  children: ReactNode;
}) {
  const { username } = await params;
  const user = await currentUser();
  if (user && user.username !== username) notFound();
  return children;
}
