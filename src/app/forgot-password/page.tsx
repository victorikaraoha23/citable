import { Suspense } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";

export const metadata = { referrer: "no-referrer" };
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return <main className="min-h-screen bg-[#fbfaf6] px-5 py-8 text-[#17231b] dark:bg-[#0e1712] dark:text-[#f0f4f1]">
    <header className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between"><Brand href="/" iconSize={38} /><Link href="/" className="text-[12px] font-semibold text-[#68756c] dark:text-[#aab6ad]">Back to home ↗</Link></header>
    <section className="mx-auto mt-16 w-full max-w-[440px] rounded-[22px] border border-[#e2e8e2] bg-white/90 p-7 shadow-[0_24px_80px_rgba(22,44,29,.09)] dark:border-white/10 dark:bg-[#151d18]/95 sm:p-9">
      <p className="text-[10px] font-bold tracking-[.17em] text-[#39734e]">ACCOUNT RECOVERY</p>
      <h1 className="mt-3 text-[34px] font-semibold tracking-[-.055em]">Reset your password.</h1>
      <p className="mt-3 text-[13px] leading-6 text-[#718077] dark:text-[#aab6ad]">We'll help you get back into your Citable account securely.</p>
      <Suspense fallback={<p className="mt-8 text-sm text-[#718077]">Loading…</p>}><ForgotPasswordForm /></Suspense>
    </section>
  </main>;
}
