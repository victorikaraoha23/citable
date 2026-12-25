"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

export function ForgotPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const email = params.get("email") || "";
  const [address, setAddress] = useState(email);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const endpoint = token ? "/api/auth/password-reset/confirm" : "/api/auth/password-reset";
      if (token && password !== confirmation) throw new Error("Your passwords do not match.");
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(token ? { token, password } : { email: address }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
      setMessage(token ? "Your password has been updated. You can now sign in." : "If an account exists for that address, password reset instructions will arrive by email.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  const inputClass = "mt-2 h-12 w-full rounded-xl border border-[#dfe7df] bg-white px-3.5 text-[13px] text-[#17231b] outline-none transition placeholder:text-[#a0aaa2] focus:border-[#39734e] focus:ring-2 focus:ring-[#39734e]/15 dark:border-white/10 dark:bg-[#101813] dark:text-white";
  return <form onSubmit={submit} className="mt-8 space-y-4">
    {!token ? <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">Email address<input className={inputClass} type="email" autoComplete="email" value={address} onChange={e => setAddress(e.target.value)} required maxLength={254} /></label> : <>
      <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">New password<input className={inputClass} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={10} maxLength={128} /></label>
      <label className="block text-[11px] font-semibold text-[#536258] dark:text-[#c0cbc2]">Confirm new password<input className={inputClass} type="password" autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} required minLength={10} maxLength={128} /></label>
    </>}
    {message && <p role="status" className="rounded-xl bg-[#eff6ef] px-3.5 py-3 text-[11px] leading-5 text-[#286541] dark:bg-[#1d3528] dark:text-[#bfe4cb]">{message}</p>}
    {error && <p role="alert" className="rounded-xl bg-[#fff0ed] px-3.5 py-3 text-[11px] leading-5 text-[#a33b2b] dark:bg-[#3a211d] dark:text-[#ffc2b7]">{error}</p>}
    {!message && <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#173c2c] px-5 text-[13px] font-semibold text-white transition hover:bg-[#24543b] disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Please wait…" : token ? "Update password" : "Send reset instructions"}</button>}
    <a href="/sign-in" className="block text-center text-[11px] font-semibold text-[#39734e] hover:underline dark:text-[#bfe4cb]">Back to sign in</a>
  </form>;
}
