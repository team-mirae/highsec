"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/linktools", "LinkTools"],
  ["/textarts", "TextArts"],
  ["/haulingfees", "HaulingFees"],
  ["/api", "API"],
  ["/about", "About"],
] as const;

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
