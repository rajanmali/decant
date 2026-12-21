import NavLinks from "@/components/NavLinks";
import { currentUser } from "@/lib/api";

// The phone's bottom bar. Only for someone signed in, since the pages are for their own data.
export default async function TabBar() {
  if (!(await currentUser())) return null;
  return <NavLinks variant="tabs" />;
}
