import Link from "next/link";
import AccountMenu from "@/components/AccountMenu";
import NavLinks from "@/components/NavLinks";
import { currentUser } from "@/lib/api";

export default async function AccountNav() {
  const user = await currentUser();

  if (!user) {
    return (
      <>
        <Link href="/demo" className="ml-auto py-2 underline underline-offset-4">
          Try the demo
        </Link>
        <Link href="/sign-in" className="py-2 underline underline-offset-4">
          Sign in
        </Link>
      </>
    );
  }

  const name = user.display_name ?? user.email;

  return (
    <>
      <NavLinks variant="inline" username={user.username} name={name} />
      <AccountMenu variant="header" name={name} username={user.username} />
    </>
  );
}
