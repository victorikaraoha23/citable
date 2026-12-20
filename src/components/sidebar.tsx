"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: "📊" },
  { name: "Chat", href: "/dashboard/chat", icon: "💬" },
  { name: "Gaps", href: "/dashboard/gaps", icon: "⚠️" },
  { name: "Brief", href: "/dashboard/brief", icon: "📋" },
  { name: "Sources", href: "/dashboard/sources", icon: "📚" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggle } = useThemeContext();

  return (
    <aside className="hidden md:flex md:flex-col relative shrink-0 h-full w-64 border-r border-border bg-background">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-primary font-bold text-xl">C</span>
          <span className="font-bold text-xl tracking-tight">Citable</span>
        </div>
        <button
          onClick={() => toggle(theme === "dark" ? "light" : "dark")}
          className="rounded-md p-2 text-muted-foreground hover:bg-accent"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </div>
      <nav className="mt-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <span>{item.icon}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto p-4 border-t border-border text-xs text-muted-foreground">
        Authentication will be added in a later release.
      </div>
    </aside>
  );
}
