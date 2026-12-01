"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginStorefrontAccount, registerStorefrontAccount } from "../account/actions";

export function AccountForm({ storeId, storeName, mode }: { storeId: string; storeName: string; mode: "login" | "signup" }) {
  const actionToRun = mode === "login"
    ? loginStorefrontAccount.bind(null, storeId)
    : registerStorefrontAccount.bind(null, storeId);
  const [state, action, pending] = useActionState(actionToRun, null);
  const isSignup = mode === "signup";

  return <main className="min-h-screen bg-[#f7f8f6] px-4 py-8 sm:py-14">
    <div className="mx-auto max-w-md">
      <Link href={`/shop/${encodeURIComponent(storeId)}`} className="inline-flex items-center gap-2 text-sm font-medium text-[#1b5e4b]">
        <span aria-hidden="true">←</span> Back to {storeName}
      </Link>
      <section className="card mt-6 overflow-hidden">
        <div className="bg-[#163e32] px-7 py-8 text-white">
          <div className="text-sm font-semibold uppercase tracking-[0.18em] text-white/65">{storeName}</div>
          <h1 className="mt-3 text-3xl font-semibold">{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-sm text-white/75">{isSignup ? "Save your details for a quicker checkout." : "Sign in to use your saved customer details."}</p>
        </div>
        <form action={action} className="p-6 sm:p-7">
          {state?.error && <div role="alert" className="flash flash-bad">{state.error}</div>}
          {isSignup && <>
            <div className="field"><label className="label" htmlFor="account-name">Full name</label><input id="account-name" name="name" className="input" autoComplete="name" maxLength={120} required /></div>
            <div className="field"><label className="label" htmlFor="account-phone">Phone (optional)</label><input id="account-phone" name="phone" className="input" autoComplete="tel" maxLength={40} /></div>
            <div className="field"><label className="label" htmlFor="account-address">Address (optional)</label><input id="account-address" name="address" className="input" autoComplete="street-address" maxLength={300} /></div>
          </>}
          <div className="field"><label className="label" htmlFor="account-email">Email</label><input id="account-email" name="email" type="email" className="input" autoComplete="email" maxLength={254} required /></div>
          <div className="field"><label className="label" htmlFor="account-password">Password</label><input id="account-password" name="password" type="password" className="input" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} maxLength={128} required /></div>
          {isSignup && <div className="field"><label className="label" htmlFor="account-confirm">Confirm password</label><input id="account-confirm" name="confirm_password" type="password" className="input" autoComplete="new-password" minLength={8} maxLength={128} required /></div>}
          <button className="btn btn-primary btn-block mt-2" disabled={pending}>{pending ? "Please wait..." : isSignup ? "Create account" : "Sign in"}</button>
          <p className="mt-5 text-center text-sm text-[var(--muted)]">
            {isSignup ? "Already have an account?" : "New to this store?"}{" "}
            <Link href={`/shop/${encodeURIComponent(storeId)}/${isSignup ? "login" : "signup"}`} className="font-semibold text-[#1b5e4b] hover:underline">
              {isSignup ? "Sign in" : "Create account"}
            </Link>
          </p>
        </form>
      </section>
      <p className="mt-5 text-center text-xs text-[var(--muted)]">Your account is private to this store.</p>
    </div>
  </main>;
}
