import { cookies } from "next/headers";
import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import { getUser } from "@/lib/api";

export default async function AccountNav() {
  const session = (await cookies()).get("decant_session")?.value;
  const user = session ? await getUser(session) : null;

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
