"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { navLinks, features, pricingTiers } from "@/components/landing-data";

export default function LandingPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2"
          >
            <span className="text-primary font-bold text-xl">C</span>
            <span className="font-bold text-xl tracking-tight">Citable</span>
          </Link>
          <div className="hidden sm:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Button asChild>
              <Link href="/dashboard">Open dashboard</Link>
            </Button>
          </div>
        </div>
      </nav>

      <section className="px-6 py-24 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4">
            Self-Improving
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 text-foreground">
            Support chatbots that{" "}
            <span className="text-primary font-bold">tell you what they don't know</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Upload your docs, get a chat widget that cites its sources, and every
            time it can't answer confidently — it drafts the missing document for
            your approval. The gap brief is the product.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <Link href="/dashboard">Get started</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/pricing">View pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="px-6 py-24 bg-muted/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4 text-foreground">Why Citable</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Most chatbots answer badly and silently. Citable surfaces every gap
              and lets your team close it.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.name}
                className="rounded-xl border border-input bg-card p-6 hover:border-primary/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                  {f.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2 text-foreground">{f.name}</h3>
                <p className="text-sm text-muted-foreground">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4 text-foreground">Simple pricing</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              No hidden fees. No credit card required to start.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {pricingTiers.map((tier) => (
              <div
                key={tier.name}
                className={cn(
                  "rounded-2xl border p-6 flex flex-col relative",
                  tier.popular
                    ? "border-primary bg-primary/5"
                    : "border-input bg-background"
                )}
              >
                <div className="mb-4">
                  {tier.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded">
                      Most popular
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-foreground">{tier.name}</h3>
                  <p className="text-sm text-muted-foreground">{tier.description}</p>
                </div>
                <div className="mb-6">
                  <span className="text-3xl font-bold text-foreground">{tier.price}</span>
                  <span className="text-sm text-muted-foreground">{tier.period}</span>
                </div>
                <ul className="space-y-3 text-sm text-muted-foreground mb-6">
                  {tier.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-500">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={tier.variant}
                  className="w-full"
                  size="lg"
                >
                  {tier.button}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-background py-12 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Citable helps support teams build reliable, source-backed answers from their documentation.
        </p>
      </footer>
    </div>
  );
}
