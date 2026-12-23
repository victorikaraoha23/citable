import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

type AuthScreenProps = {
  mode: "sign-in" | "sign-up";
  children?: ReactNode;
};

const copy = {
  "sign-in": {
    eyebrow: "WELCOME BACK",
    title: "Your knowledge,",
    accent: "within reach.",
    description: "Sign in to continue building a support experience grounded in what your team knows.",
    action: "Continue to sign in",
    switchText: "New to Citable?",
    switchLabel: "Create an account",
    switchHref: "/sign-up",
    endpoint: "/api/auth/sign-in",
    note: "Secure sign-in powered by WorkOS",
  },
  "sign-up": {
    eyebrow: "GET STARTED",
    title: "Make every answer",
    accent: "count.",
    description: "Create your Citable account and turn scattered company knowledge into answers your team can trust.",
    action: "Create your account",
    switchText: "Already have an account?",
    switchLabel: "Sign in",
    switchHref: "/sign-in",
    endpoint: "/api/auth/sign-up",
    note: "Free to get started · No credit card required",
  },
} as const;

export function AuthScreen({ mode }: AuthScreenProps) {
  const content = copy[mode];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fbfaf6] text-[#17231b] dark:bg-[#0e1712] dark:text-[#f0f4f1]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-44 h-[520px] w-[520px] rounded-full bg-[#dcebdc]/70 blur-3xl dark:bg-[#1d3528]/50" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-64 -right-36 h-[560px] w-[560px] rounded-full bg-[#eaf0c9]/65 blur-3xl dark:bg-[#28351e]/35" />

      <header className="relative z-10 mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 lg:px-8">
        <Brand href="/" iconSize={38} />
        <Link href="/" className="text-[12px] font-semibold text-[#68756c] transition hover:text-[#173c2c] dark:text-[#aab6ad] dark:hover:text-white">
          Back to home <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-76px)] max-w-[1240px] items-center gap-12 px-5 pb-16 pt-8 lg:grid-cols-[1fr_.82fr] lg:gap-24 lg:px-8 lg:pb-24">
        <section className="hidden max-w-[560px] lg:block">
          <div className="mb-6 inline-flex items-center gap-2 text-[10px] font-bold tracking-[.16em] text-[#39734e]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#398454]" />
            KNOWLEDGE THAT CAN SHOW ITS WORK
          </div>
          <h1 className="text-[58px] font-semibold leading-[1.02] tracking-[-.065em] xl:text-[68px]">
            Answers backed by <span className="font-serif font-normal italic text-[#31734b]">evidence.</span>
          </h1>
          <p className="mt-6 max-w-[440px] text-[15px] leading-7 text-[#68756c] dark:text-[#aab6ad]">
            Citable helps your team answer confidently, see the sources behind every response, and improve the knowledge you rely on.
          </p>
          <div className="mt-12 grid max-w-[460px] grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#e1e8e2] bg-white/75 p-4 backdrop-blur dark:border-white/10 dark:bg-white/[.04]">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf2ec] text-[#286541] dark:bg-[#1d3528] dark:text-[#bfe4cb]">↗</span>
              <p className="mt-4 text-[12px] font-semibold">Evidence first</p>
              <p className="mt-1 text-[11px] leading-5 text-[#78847c] dark:text-[#aab6ad]">Answers linked to approved sources.</p>
            </div>
            <div className="rounded-2xl border border-[#e1e8e2] bg-white/75 p-4 backdrop-blur dark:border-white/10 dark:bg-white/[.04]">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f0f4d9] text-[#647b2d] dark:bg-[#343d22] dark:text-[#d9f078]">✳</span>
              <p className="mt-4 text-[12px] font-semibold">Human reviewed</p>
              <p className="mt-1 text-[11px] leading-5 text-[#78847c] dark:text-[#aab6ad]">Close knowledge gaps with care.</p>
            </div>
          </div>
          <p className="mt-12 text-[10px] font-medium tracking-[.04em] text-[#9aa49d]">ANSWERS WITH EVIDENCE. IMPROVEMENTS WITH PEOPLE.</p>
        </section>

        <section className="mx-auto w-full max-w-[460px]">
          <div className="rounded-[22px] border border-[#e2e8e2] bg-white/90 p-6 shadow-[0_24px_80px_rgba(22,44,29,.09)] backdrop-blur-xl dark:border-white/10 dark:bg-[#151d18]/95 sm:p-9">
            <div className="mb-8 lg:hidden"><Brand href="/" iconSize={34} /></div>
            <p className="text-[10px] font-bold tracking-[.17em] text-[#39734e]">{content.eyebrow}</p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.05] tracking-[-.055em] sm:text-[40px]">
              {content.title} <span className="font-serif font-normal italic text-[#31734b]">{content.accent}</span>
            </h2>
            <p className="mt-3 text-[13px] leading-6 text-[#718077] dark:text-[#aab6ad]">{content.description}</p>

            <Link href={content.endpoint} className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173c2c] px-5 text-[13px] font-semibold text-white shadow-[0_5px_14px_rgba(23,60,44,.16)] transition hover:-translate-y-0.5 hover:bg-[#24543b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6f9c7b] focus-visible:ring-offset-2">
              {content.action} <span aria-hidden="true">↗</span>
            </Link>
            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-[#e8ede8] dark:bg-white/10" />
              <span className="text-[9px] font-medium uppercase tracking-[.13em] text-[#9aa49d]">secure authentication</span>
              <span className="h-px flex-1 bg-[#e8ede8] dark:bg-white/10" />
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-[#f5f8f4] px-3.5 py-3 dark:bg-white/[.04]">
              <span className="mt-0.5 text-[12px] text-[#39734e]">✓</span>
              <p className="text-[10px] leading-5 text-[#718077] dark:text-[#aab6ad]">{content.note}. Your credentials are handled securely by WorkOS.</p>
            </div>
            <p className="mt-7 text-center text-[12px] text-[#77837a] dark:text-[#aab6ad]">
              {content.switchText}{" "}
              <Link href={content.switchHref} className="font-semibold text-[#286541] underline-offset-4 hover:underline dark:text-[#bfe4cb]">{content.switchLabel}</Link>
            </p>
          </div>
          <p className="mt-5 text-center text-[10px] text-[#9aa49d]">By continuing, you agree to use Citable responsibly.</p>
        </section>
      </div>
    </main>
  );
}
