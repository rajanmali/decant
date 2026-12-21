import NavLinks from "@/components/NavLinks";
import { currentUser } from "@/lib/api";

// The phone's bottom bar. Only for someone signed in, since the pages are for their own data.
export default async function TabBar() {
  const user = await currentUser();
  if (!user) return null;
  return (
    <NavLinks variant="tabs" username={user.username} name={user.display_name ?? user.email} />
  );
}
