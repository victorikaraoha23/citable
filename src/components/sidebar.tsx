"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import { useAuth } from "@workos-inc/authkit-nextjs/components";

const groups = [
  { label: "YOUR WORKSPACE", items: [
    { label: "Overview", href: "/dashboard", icon: "◫" },
    { label: "Ask Citable", href: "/dashboard/chat", icon: "⌕" },
  ] },
  { label: "KNOWLEDGE SYSTEM", items: [
    { label: "Source library", href: "/dashboard/sources", icon: "▤" },
    { label: "Knowledge gaps", href: "/dashboard/gaps", icon: "◌" },
    { label: "Weekly brief", href: "/dashboard/brief", icon: "▧" },
  ] },
  { label: "ON YOUR WEBSITE", items: [
    { label: "Chat experience", href: "/dashboard/widget", icon: "⌘" },
  ] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggle } = useThemeContext();
  const [workspaceName, setWorkspaceName] = useState("No workspace selected");
  const { user } = useAuth();
  const isDark = theme === "dark";
  useEffect(() => {
    const syncWorkspace = () => {
      const id = localStorage.getItem("citable_workspace");
      setWorkspaceName(id ? localStorage.getItem("citable_workspace_name") || "Your workspace" : "No workspace selected");
    };
    syncWorkspace();
    window.addEventListener("citable-workspace-change", syncWorkspace);
    return () => window.removeEventListener("citable-workspace-change", syncWorkspace);
  }, [pathname]);
  return <aside className="fixed inset-y-0 left-0 z-40 hidden h-dvh w-[264px] flex-col overflow-y-auto overscroll-contain border-r border-[#e7e9e1] bg-[#fffefa] px-4 pb-5 pt-6 dark:border-white/10 dark:bg-[#111b15] md:flex">
    <div className="mb-9 flex items-center px-2">
      <Brand href="/dashboard" iconSize={40} />
      <span className="ml-auto rounded-full border border-[#e5e9df] px-2 py-1 text-[8px] font-bold uppercase tracking-[.14em] text-[#778278] dark:border-white/10 dark:text-[#aab6ad]">Beta</span>
    </div>
    <div className="dashboard-grid mb-7 rounded-2xl border border-[#e6eae1] p-3 dark:border-white/10">
      <p className="px-1 text-[8px] font-bold uppercase tracking-[.18em] text-[#8a958b]">A living knowledge base</p>
      <div className="mt-3 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#eaf2ec] text-[12px] font-bold text-[#286141] dark:bg-[#254334] dark:text-[#c6ebd1]">W</span><div className="min-w-0"><p className="truncate text-[11px] font-semibold text-[#25352a] dark:text-[#edf3ee]">{workspaceName}</p><p className="mt-0.5 text-[9px] text-[#879188]">{workspaceName === "No workspace selected" ? "Choose a workspace to get started" : "Account-owned workspace"}</p></div></div>
    </div>
    <nav className="space-y-7">
      {groups.map(group => <div key={group.label}><p className="mb-2.5 px-3 text-[8px] font-bold tracking-[.19em] text-[#9aa39b]">{group.label}</p><div className="space-y-1">{group.items.map(item => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("nav-item", active ? "nav-item-active" : "nav-item-idle")}>
          <span className={cn("grid h-6 w-6 place-items-center text-[17px]", active ? "text-[#287247]" : "text-[#98a39a]")}>{item.icon}</span>{item.label}
        </Link>;
      })}</div></div>)}
    </nav>
    <div className="mt-auto rounded-2xl bg-[#173c2c] p-4 text-white">
      <div className="flex items-center justify-between"><span className="text-[8px] font-bold uppercase tracking-[.18em] text-[#b8d4bf]">The Citable principle</span><span className="text-[#d9f078]">✳</span></div>
      <p className="mt-3 font-serif text-[19px] italic leading-tight">Good answers show their work.</p>
      <p className="mt-2 text-[9px] leading-4 text-[#c6d8ca]">Every response should lead back to evidence. Every gap is a chance to improve.</p>
    </div>
    <div className="mt-4 border-t border-[#e7e9e1] pt-4 dark:border-white/10"><div className="flex items-center gap-2 px-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#eaf2ec] text-[11px] font-bold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">{user?.email?.slice(0,1).toUpperCase() || "U"}</span><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-[#25352a] dark:text-[#edf3ee]">{user?.firstName || user?.email || "Signed in"}</p><p className="truncate text-[9px] text-[#879188]">{user?.email || "WorkOS account"}</p></div><form action="/sign-out" method="post"><button type="submit" className="text-[10px] font-semibold text-[#68756c] hover:text-rose-600 dark:text-[#aab6ad]">Sign out</button></form></div></div>
    <button onClick={() => toggle(isDark ? "light" : "dark")} className="mt-4 flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[11px] font-semibold text-[#68756c] transition hover:bg-[#f0f3ef] dark:text-[#aab6ad] dark:hover:bg-white/[.06]"><span className="text-base">{isDark ? "☼" : "◐"}</span>{isDark ? "Switch to light" : "Switch to dark"}<span className="ml-auto text-[9px] text-[#9aa39b]">APPEARANCE</span></button>
  </aside>;
}
