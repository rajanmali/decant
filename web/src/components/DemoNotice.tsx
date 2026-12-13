import Link from "next/link";
import { isDemo } from "@/lib/api";

export default async function DemoNotice() {
  if (!(await isDemo())) return null;
  return (
    <p className="border-line border-b px-4 py-2 text-center text-sm">
      This is a demo, so nothing can be changed.{" "}
      <Link href="/sign-in" className="underline">
        Sign in
      </Link>{" "}
      to keep your own.
    </p>
  );
}
