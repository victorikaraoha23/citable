"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme-provider";
const titles: Record<string, string> = { "/dashboard": "Overview", "/dashboard/chat": "Ask Citable", "/dashboard/sources": "Sources", "/dashboard/gaps": "Knowledge gaps", "/dashboard/brief": "Weekly brief", "/dashboard/widget": "Website chat" };
const links = [["Overview", "/dashboard"], ["Ask", "/dashboard/chat"], ["Sources", "/dashboard/sources"], ["Gaps", "/dashboard/gaps"], ["Brief", "/dashboard/brief"], ["Website chat", "/dashboard/widget"]];
export function TopNav({ title }: { title: string }) {
  const pathname = usePathname();
  const { theme, toggle } = useThemeContext();
  return <header className="sticky top-0 z-30 border-b border-[#e8ebee] bg-white/95 backdrop-blur dark:border-white/10 dark:bg-[#111714]/95">
    <div className="flex h-[66px] items-center justify-between px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#173c2c] text-sm font-bold text-white md:hidden">c.</span><div><p className="hidden text-[9px] font-semibold uppercase tracking-[.14em] text-[#98a29b] sm:block">Workspace</p><h1 className="text-[14px] font-semibold tracking-[-.02em] text-[#202722] dark:text-white">{titles[pathname] || title}</h1></div></div>
      <div className="flex items-center gap-2 sm:gap-4"><button aria-label="Toggle appearance" onClick={() => toggle(theme === "dark" ? "light" : "dark")} className="grid h-8 w-8 place-items-center rounded-lg text-[#68746c] hover:bg-[#f3f5f3] dark:text-[#b3c0b6] dark:hover:bg-white/[.06]">{theme === "dark" ? "☼" : "◐"}</button><Link href="/" className="hidden text-[11px] font-medium text-[#6c776f] hover:text-[#1f5b39] sm:inline-flex">Visit website ↗</Link><span className="grid h-8 w-8 place-items-center rounded-full bg-[#e8f0ea] text-[11px] font-semibold text-[#285b3b] dark:bg-[#294334] dark:text-[#d4ebdb]">C</span></div>
    </div>
    <nav aria-label="Mobile workspace navigation" className="flex gap-1 overflow-x-auto border-t border-[#f0f2f0] px-3 py-2 md:hidden dark:border-white/5">{links.map(([label, href]) => <Link key={href} href={href} className={`shrink-0 rounded-md px-3 py-2 text-[11px] font-medium ${pathname === href ? "bg-[#edf4ef] text-[#1e5a38] dark:bg-[#1d3528] dark:text-[#c9ecd4]" : "text-[#778179]"}`}>{label}</Link>)}</nav>
  </header>;
}
