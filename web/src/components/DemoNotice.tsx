import Link from "next/link";
import { isDemo } from "@/lib/api";

export default async function DemoNotice() {
  if (!(await isDemo())) return null;
  return (
    // A landmark, so screen reader users moving between regions do not skip past it.
    // It streams in after the page, so it sits over the bottom edge and pushes nothing down.
    <aside aria-label="About the demo" data-demo-notice className="bg-background sticky bottom-0">
      <p className="border-line border-t px-4 py-2 text-center text-sm">
        This is a demo, so nothing can be changed.{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to keep your own.
      </p>
    </aside>
  );
}
