import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import { currentUser } from "@/lib/api";

export default async function AccountNav() {
  const user = await currentUser();

  if (!user) {
    return (
      <Link href="/sign-in" className="py-2 underline">
        Sign in
      </Link>
    );
  }

  return (
    <>
      <Link href="/collection" className="mr-auto shrink-0 py-2 underline">
        Collection
      </Link>
      <span className="text-muted min-w-0 truncate">{user.display_name ?? user.email}</span>
      <SignOutButton />
    </>
  );
}
