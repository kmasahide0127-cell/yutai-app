"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** 現在地(同じパス、または配下のページ)に aria-current を付けるナビゲーションリンク */
export function NavLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} className={className} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
