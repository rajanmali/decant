"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountMenu from "@/components/AccountMenu";

const searchIcon = (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </svg>
);

type Props = { variant: "tabs" | "inline"; username: string; name: string };

// Two places to go: Search, and your account menu, which holds your pages. On a phone they are
// the two halves of a bar under the thumb; on a wider screen Search sits in the header beside the
// menu button. The page you are on is marked with aria-current, not by colour alone.
export default function NavLinks({ variant, username, name }: Props) {
  const path = usePathname();
  const onSearch = path === "/";

  if (variant === "inline") {
    return (
      <nav aria-label="Main" className="mr-auto ml-6 hidden shrink-0 md:flex">
        <Link
          href="/"
          aria-current={onSearch ? "page" : undefined}
          className="decoration-amber rounded-sm py-2 whitespace-nowrap underline-offset-4 aria-[current=page]:underline aria-[current=page]:decoration-2 hover:underline"
        >
          Search
        </Link>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Main"
      className="border-line bg-background/95 border-t backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-2 pb-[env(safe-area-inset-bottom)]">
        <li>
          <Link
            href="/"
            aria-current={onSearch ? "page" : undefined}
            className="text-muted aria-[current=page]:text-foreground flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-xs aria-[current=page]:font-semibold"
          >
            <span className="relative">
              {searchIcon}
              {onSearch && (
                <span
                  aria-hidden="true"
                  className="bg-amber absolute -top-1 -right-1 size-2 rounded-full"
                />
              )}
            </span>
            Search
          </Link>
        </li>
        <li>
          <AccountMenu variant="tab" name={name} username={username} />
        </li>
      </ul>
    </nav>
  );
}
