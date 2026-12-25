"use client";

import { useState, type FormEvent } from "react";

type AuthMode = "sign-in" | "sign-up";

type AuthFormProps = { mode: AuthMode };

export function AuthForm({ mode }: AuthFormProps) {
  const [step, setStep] = useState<"credentials" | "verification">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [userId, setUserId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const endpoint = step === "verification"
        ? "/api/auth/verify-email"
        : mode === "sign-in" ? "/api/auth/sign-in" : "/api/auth/sign-up";
      const payload = step === "verification"
        ? { userId, email, password, code }
        : mode === "sign-in"
          ? { email, password }
          : { email, password, firstName, lastName };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; userId?: string; verificationRequired?: boolean };

      if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");

      if (result.verificationRequired && result.userId) {
        setUserId(result.userId);
        setStep("verification");
        setNotice("We've sent a verification code to your email. Enter it below to finish creating your account.");
        return;
      }

      window.location.assign("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-2 h-12 w-full rounded-xl border border-[#dfe7df] bg-white px-3.5 text-[13px] text-[#17231b] outline-none transition placeholder:text-[#a0aaa2] focus:border-[#39734e] focus:ring-2 focus:ring-[#39734e]/15 dark:border-white/10 dark:bg-[#101813] dark:text-white dark:placeholder:text-[#718077]";

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      {step === "credentials" ? (
        <>
          {mode === "sign-up" && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">
                First name
                <input className={inputClass} autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} required maxLength={80} />
              </label>
              <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">
                Last name
                <input className={inputClass} autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} required maxLength={80} />
              </label>
            </div>
          )}
          <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">
            Email address
            <input className={inputClass} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} />
          </label>
          <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">
            Password
            <input className={inputClass} type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} required minLength={10} maxLength={128} />
          </label>
          {mode === "sign-in" && (
            <div className="text-right">
              <a href="/forgot-password" className="text-[11px] font-semibold text-[#39734e] hover:underline dark:text-[#bfe4cb]">Forgot password?</a>
            </div>
          )}
        </>
      ) : (
        <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">
          Verification code
          <input className={inputClass} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} required minLength={6} maxLength={10} placeholder="Enter the code from your email" />
        </label>
      )}

      {notice && <p role="status" className="rounded-xl bg-[#eff6ef] px-3.5 py-3 text-[11px] leading-5 text-[#286541] dark:bg-[#1d3528] dark:text-[#bfe4cb]">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-[#fff0ed] px-3.5 py-3 text-[11px] leading-5 text-[#a33b2b] dark:bg-[#3a211d] dark:text-[#ffc2b7]">{error}</p>}

      <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173c2c] px-5 text-[13px] font-semibold text-white shadow-[0_5px_14px_rgba(23,60,44,.16)] transition hover:-translate-y-0.5 hover:bg-[#24543b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6f9c7b] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? "Please wait…" : step === "verification" ? "Verify email" : mode === "sign-in" ? "Sign in" : "Create account"}
      </button>
      {step === "verification" && (
        <button type="button" onClick={() => { setStep("credentials"); setCode(""); setNotice(""); setError(""); }} className="w-full text-center text-[11px] font-semibold text-[#68756c] hover:text-[#173c2c] dark:text-[#aab6ad] dark:hover:text-white">
          Back to account details
        </button>
      )}
    </form>
  );
}
