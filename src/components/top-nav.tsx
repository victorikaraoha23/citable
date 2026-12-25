"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useThemeContext } from "@/components/theme-provider";
import { Brand } from "@/components/brand";

const titles: Record<string, string> = { "/dashboard": "Overview", "/dashboard/chat": "Ask Citable", "/dashboard/sources": "Source library", "/dashboard/gaps": "Knowledge gaps", "/dashboard/brief": "Weekly brief", "/dashboard/widget": "Chat experience" };
const links = [["Home", "/dashboard"], ["Ask", "/dashboard/chat"], ["Sources", "/dashboard/sources"], ["Gaps", "/dashboard/gaps"], ["Brief", "/dashboard/brief"], ["Website", "/dashboard/widget"]];

export function TopNav({ title }: { title: string }) {
  const pathname = usePathname();
  const { theme, toggle } = useThemeContext();
  const [workspaceActive, setWorkspaceActive] = useState(false);
  useEffect(() => {
    const syncWorkspace = () => setWorkspaceActive(Boolean(localStorage.getItem("citable_workspace")));
    syncWorkspace();
    window.addEventListener("citable-workspace-change", syncWorkspace);
    return () => window.removeEventListener("citable-workspace-change", syncWorkspace);
  }, [pathname]);

  return <header className="sticky top-0 z-30 border-b border-[#e7e9e1]/90 bg-[#fbfaf6]/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0e1712]/90">
    <div className="flex h-[68px] items-center justify-between px-4 sm:px-7 lg:px-10">
      <div className="flex items-center gap-3"><span className="md:hidden"><Brand href="/dashboard" compact iconSize={36} /></span><div><p className="hidden text-[8px] font-bold uppercase tracking-[.19em] text-[#8b968d] sm:block">CITABLE / WORKSPACE</p><p className="mt-0.5 text-[13px] font-semibold tracking-[-.025em] text-[#202c23] dark:text-white">{titles[pathname] || title}</p></div></div>
      <div className="flex items-center gap-2 sm:gap-4"><span className="hidden rounded-full border border-[#e4e9df] px-3 py-1.5 text-[9px] font-semibold text-[#7c887e] lg:inline-flex dark:border-white/10 dark:text-[#aab6ad]">{workspaceActive ? "WORKSPACE SELECTED" : "SETUP REQUIRED"}</span><button aria-label="Toggle appearance" onClick={() => toggle(theme === "dark" ? "light" : "dark")} className="grid h-9 w-9 place-items-center rounded-xl text-[#68746c] transition hover:bg-[#edf1eb] dark:text-[#b3c0b6] dark:hover:bg-white/[.06] md:hidden">{theme === "dark" ? "☼" : "◐"}</button><Link href="/" className="hidden text-[10px] font-semibold text-[#68756c] transition hover:text-[#1f5b39] sm:inline-flex">View site ↗</Link><form action="/sign-out" method="post"><button type="submit" className="inline-flex min-h-9 items-center rounded-xl border border-[#e4e9df] px-3 text-[10px] font-semibold text-[#68756c] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-white/10 dark:text-[#b3c0b6] dark:hover:border-rose-900/50 dark:hover:bg-rose-950/30 dark:hover:text-rose-300">Sign out</button></form></div>
    </div>
    <nav aria-label="Mobile workspace navigation" className="flex flex-wrap gap-1 border-t border-[#e9ece5] px-3 py-2 md:hidden dark:border-white/5">{links.map(([label, href]) => { const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href)); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[11px] font-semibold transition ${active ? "bg-[#173c2c] text-white shadow-sm" : "text-[#778179] hover:bg-[#edf1eb] dark:text-[#b0bcb2] dark:hover:bg-white/[.06]"}`}>{label}</Link>; })}</nav>
  </header>;
}
