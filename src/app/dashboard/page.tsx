"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const quickLinks = [
  { name: "Chat", href: "/dashboard/chat", icon: "💬" },
  { name: "Gaps", href: "/dashboard/gaps", icon: "⚠️" },
  { name: "Brief", href: "/dashboard/brief", icon: "📋" },
  { name: "Sources", href: "/dashboard/sources", icon: "📚" },
];

export default function DashboardHome() {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Monitor gaps, review drafts, and manage your knowledge base.
        </p>
      </div>

      <div className="grid md:grid-cols-4 gap-6">
        {quickLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.name}
              href={link.href}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-4 text-center hover:border-indigo-200 transition-colors",
                isActive
                  ? "border-indigo-600 bg-indigo-50"
                  : "border-input bg-background hover:bg-white"
              )}
            >
              <span className="text-2xl">{link.icon}</span>
              <span className="text-sm font-medium">{link.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="rounded-xl border border-input bg-background p-6">
        <h2 className="text-lg font-semibold mb-4">Quick actions</h2>
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/dashboard/sources">Add a source</Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/chat">Start chatting</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/gaps">Review gaps</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
