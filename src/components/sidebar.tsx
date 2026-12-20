"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const groups = [
  { label: "WORKSPACE", items: [
    { label: "Overview", href: "/dashboard", icon: "▦" },
    { label: "Ask Citable", href: "/dashboard/chat", icon: "⌕" },
  ] },
  { label: "KNOWLEDGE", items: [
    { label: "Sources", href: "/dashboard/sources", icon: "▤" },
    { label: "Knowledge gaps", href: "/dashboard/gaps", icon: "◌" },
    { label: "Weekly brief", href: "/dashboard/brief", icon: "▧" },
  ] },
  { label: "PUBLISH", items: [
    { label: "Website chat", href: "/dashboard/widget", icon: "⌘" },
  ] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggle } = useThemeContext();
  const isDark = theme === "dark";
  return <aside className="hidden w-[248px] shrink-0 flex-col border-r border-[#e8ebee] bg-white px-4 py-5 dark:border-white/10 dark:bg-[#111714] md:flex">
    <Link href="/dashboard" className="mb-9 flex items-center gap-3 px-2">
      <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#173c2c] text-[19px] font-bold tracking-[-.08em] text-white">c.</span>
      <span className="text-[19px] font-semibold tracking-[-.055em] text-[#171b19] dark:text-white">citable</span>
      <span className="ml-auto rounded-md bg-[#f1f4f2] px-1.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-[#6c7971] dark:bg-white/10 dark:text-[#a8b5ac]">Beta</span>
    </Link>
    <div className="mb-2 px-2 text-[10px] font-semibold tracking-[.13em] text-[#9aa39d]">YOUR WORKSPACE</div>
    <div className="mb-6 flex items-center gap-2.5 rounded-lg border border-[#e9ece9] bg-[#fafbfa] px-3 py-2.5 dark:border-white/10 dark:bg-white/[.035]">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-[#e8f1eb] text-[11px] font-semibold text-[#286141] dark:bg-[#254334] dark:text-[#c6ebd1]">W</span>
      <div className="min-w-0"><p className="truncate text-xs font-semibold text-[#252c27] dark:text-[#edf3ee]">Active workspace</p><p className="mt-0.5 text-[10px] text-[#87918a]">Workspace overview</p></div>
      <span className="ml-auto text-xs text-[#98a29b]">⌄</span>
    </div>
    <nav className="space-y-6">
      {groups.map(group => <div key={group.label}><p className="mb-2 px-3 text-[9px] font-semibold tracking-[.14em] text-[#9aa39d]">{group.label}</p><div className="space-y-0.5">{group.items.map(item => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("group flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors", active ? "bg-[#edf4ef] text-[#1e5a38] dark:bg-[#1d3528] dark:text-[#c9ecd4]" : "text-[#606b64] hover:bg-[#f5f7f5] hover:text-[#202a23] dark:text-[#aab6ad] dark:hover:bg-white/[.06] dark:hover:text-white")}>
          <span className={cn("grid h-5 w-5 place-items-center text-[17px]", active ? "text-[#287247]" : "text-[#929c95]")}>{item.icon}</span>{item.label}{item.label === "Knowledge gaps" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#d69c3b]" />}
        </Link>;
      })}</div></div>)}
    </nav>
    <div className="mt-auto border-t border-[#edf0ed] pt-4 dark:border-white/10">
      <button onClick={() => toggle(isDark ? "light" : "dark")} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-xs font-medium text-[#657169] hover:bg-[#f5f7f5] dark:text-[#aab6ad] dark:hover:bg-white/[.06]"><span className="text-base">{isDark ? "☼" : "◐"}</span>{isDark ? "Light appearance" : "Dark appearance"}</button>
      <div className="mt-3 flex items-center gap-2 border-t border-[#edf0ed] px-2 pt-4 dark:border-white/10"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#e7eee9] text-[10px] font-bold text-[#345b42] dark:bg-[#284333] dark:text-[#d1ead8]">C</span><div><p className="text-[11px] font-semibold text-[#3b453e] dark:text-[#e3ece5]">Citable workspace</p><p className="text-[10px] text-[#929b94]">Early access</p></div></div>
    </div>
  </aside>;
}
