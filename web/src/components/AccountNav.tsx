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
      <span className="text-muted min-w-0 truncate">{user.display_name ?? user.email}</span>
      <SignOutButton />
    </>
  );
}
