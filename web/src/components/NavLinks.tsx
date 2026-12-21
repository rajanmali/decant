"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const icon = (children: ReactNode) => (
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
    {children}
  </svg>
);

const links = (username: string) => [
  {
    href: "/",
    label: "Search",
    icon: icon(
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>,
    ),
  },
  {
    href: `/${username}/collection`,
    label: "Collection",
    icon: icon(
      <>
        <path d="M10 3h4v3l2.5 3.5V19a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9.5L10 6z" />
        <path d="M7.5 14h9" />
      </>,
    ),
  },
  {
    href: `/${username}/wear-log`,
    label: "Wear log",
    icon: icon(
      <>
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </>,
    ),
  },
  {
    href: `/${username}/wheel`,
    label: "Wheel",
    icon: icon(
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2.5" />
      </>,
    ),
  },
];

// The same four places, as a bar under the thumb on a phone and as links in the header on a
// wider screen. The page you are on is marked with aria-current, not by colour alone.
export default function NavLinks({
  variant,
  username,
}: {
  variant: "tabs" | "inline";
  username: string;
}) {
  const path = usePathname();
  const LINKS = links(username);
  const here = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  if (variant === "inline") {
    return (
      <nav aria-label="Main" className="mr-auto ml-6 hidden shrink-0 gap-5 md:flex">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={here(href) ? "page" : undefined}
            className="decoration-amber rounded-sm py-2 whitespace-nowrap underline-offset-4 aria-[current=page]:underline aria-[current=page]:decoration-2 hover:underline"
          >
            {label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Main"
      className="border-line bg-background/95 border-t backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {LINKS.map(({ href, label, icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={here(href) ? "page" : undefined}
              className="text-muted aria-[current=page]:text-foreground flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-xs aria-[current=page]:font-semibold"
            >
              <span className="relative">
                {icon}
                {here(href) && (
                  <span
                    aria-hidden="true"
                    className="bg-amber absolute -top-1 -right-1 size-2 rounded-full"
                  />
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
