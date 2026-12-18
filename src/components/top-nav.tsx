import Link from "next/link";

export function TopNav({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2"
        >
          <span className="text-primary font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </Link>
        <div className="ml-auto text-sm font-medium text-foreground">
          {title}
        </div>
      </div>
    </header>
  );
}
