import Link from "next/link";
import { Brand } from "@/components/brand";

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#fbfaf6] px-5 py-10 text-[#17231b] dark:bg-[#0e1712] dark:text-[#f0f4f1] sm:px-8 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <Brand href="/" iconSize={34} />
          <div className="flex items-center gap-4"><Link href="/sign-in" className="text-xs font-semibold text-[#286141] dark:text-[#b9dfc5]">Sign in</Link><Link href="/" className="text-xs font-semibold text-[#286141] transition hover:text-[#173c2c] dark:text-[#b9dfc5]">← Back to Citable</Link></div>
        </div>
        <section className="mx-auto mt-20 max-w-2xl text-center sm:mt-28">
          <p className="eyebrow">EARLY ACCESS</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-.06em] sm:text-6xl">Start with your knowledge. <span className="font-serif font-normal italic text-[#39734e]">Pay nothing today.</span></h1>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-muted-foreground">Citable is in early access. Workspace creation, document imports, cited answers, knowledge gaps, and the website widget are available without a subscription while billing is being prepared.</p>
        </section>
        <section className="surface mx-auto mt-12 max-w-2xl overflow-hidden">
          <div className="bg-[#173c2c] px-6 py-7 text-white sm:px-9 sm:py-9">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#c8dfce]">EARLY ACCESS</p>
            <div className="mt-3 flex items-baseline gap-2"><span className="font-serif text-5xl tracking-[-.06em]">Free</span><span className="text-xs text-[#c8dfce]">during early access</span></div>
            <p className="mt-3 max-w-lg text-xs leading-6 text-[#d7e5da]">No payment details. No trial countdown. We will publish plan limits and billing terms before charging for anything.</p>
          </div>
          <div className="p-6 sm:p-9">
            <ul className="grid gap-3 text-sm text-foreground sm:grid-cols-2">
              {[
                "Create an account and private workspace",
                "Import website pages and PDFs",
                "Add Markdown and text documents",
                "Ask questions with source citations",
                "Review and approve knowledge-gap drafts",
                "Configure the embeddable website chat",
                "Track activity in weekly briefs",
              ].map(item => <li key={item} className="flex items-start gap-2"><span className="mt-0.5 text-[#39734e]">✓</span><span>{item}</span></li>)}
            </ul>
            <Link href="/sign-up" className="action-link mt-8 w-full">Create your workspace <span aria-hidden="true">→</span></Link>
            <p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">Billing and paid plans are not available yet. Current usage limits are enforced in the product and may change before launch.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
