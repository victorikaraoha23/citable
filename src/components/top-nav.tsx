"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TopNav({ title }: { title: string }) {
  const pathname = usePathname();
  const pageTitle = ({
    "/dashboard": "Dashboard",
    "/dashboard/chat": "Chat",
    "/dashboard/sources": "Sources",
    "/dashboard/gaps": "Gaps",
    "/dashboard/brief": "Weekly brief",
  } as Record<string, string>)[pathname] || title;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2"
        >
          <span className="text-primary font-bold text-xl">C</span>
          <span className="font-bold text-xl tracking-tight">Citable</span>
        </Link>
        <div className="ml-auto text-sm font-medium text-foreground">{pageTitle}</div>
      </div>
      <nav className="md:hidden flex gap-4 overflow-x-auto border-t border-border px-4 py-2 text-xs">
        {[["Home", "/dashboard"], ["Chat", "/dashboard/chat"], ["Sources", "/dashboard/sources"], ["Gaps", "/dashboard/gaps"], ["Brief", "/dashboard/brief"]].map(([label, href]) => <Link key={href} href={href} className="whitespace-nowrap text-muted-foreground hover:text-foreground">{label}</Link>)}
      </nav>
    </header>
  );
}
