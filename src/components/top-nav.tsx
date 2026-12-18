"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function TopNav({ title }: { title: string }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-input bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2"
        >
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden sm:block text-sm font-medium text-foreground">
            {title}
          </span>
          <Badge variant="secondary">v1.0.0</Badge>
        </div>
      </div>
    </header>
  );
}
