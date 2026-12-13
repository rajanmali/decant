import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import { currentUser } from "@/lib/api";

export default async function AccountNav() {
  const user = await currentUser();

  if (!user) {
    return (
      <>
        <Link href="/demo" className="py-2 underline">
          Try the demo
        </Link>
        <Link href="/sign-in" className="py-2 underline">
          Sign in
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/collection" className="shrink-0 py-2 underline">
        Collection
      </Link>
      <Link href="/wears" className="shrink-0 py-2 underline">
        Wear log
      </Link>
      <Link href="/profile" className="mr-auto shrink-0 py-2 underline">
        Wheel
      </Link>
      <span className="text-muted min-w-0 truncate">{user.display_name ?? user.email}</span>
      <SignOutButton />
    </>
  );
}
