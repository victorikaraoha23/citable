"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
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
    <aside className="fixed left-0 top-0 h-full w-64 border-r border-input bg-background z-50">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </div>
        <button
          onClick={() =>
            toggle(theme === "dark" ? "light" : "dark")
          }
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
                  ? "bg-indigo-600/10 text-indigo-600"
                  : "text-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <span>{item.icon}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-input">
        <div className="flex items-center gap-3 rounded-md bg-accent/50 p-2">
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
            V
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">Victor</p>
            <p className="text-xs text-muted-foreground truncate">
              victorikaraoha23@gmail.com
            </p>
          </div>
          <button className="ml-auto text-xs text-muted-foreground hover:text-foreground">
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
