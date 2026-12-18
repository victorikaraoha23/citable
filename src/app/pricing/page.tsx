"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { pricingTiers } from "@/components/landing-data";

export default function PricingPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <div className="px-6 py-24 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4">
            Simple, transparent
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Pricing</h1>
          <p className="text-lg text-muted-foreground">
            Simple, transparent pricing. No hidden fees. No Stripe required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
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
                <span className="text-4xl font-bold text-foreground">{tier.price}</span>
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

        <div className="rounded-2xl border border-input bg-background p-6">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground mb-2">
                How Citable pays for itself
              </h3>
              <p className="text-sm text-muted-foreground">
                Every gap your bot finds is a missing document. Every approved
                draft makes your support team faster. The weekly brief shows you
                exactly what's improving — no silent failures, no guesswork.
              </p>
            </div>
            <div className="flex-1 text-right lg:text-left">
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Powered by OpenRouter models</li>
                <li>• Bring your own docs — we never train on your data</li>
                <li>• Read-only access to your knowledge base</li>
                <li>• Cancel anytime, no commitment</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
