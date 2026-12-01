"use client";
import { useActionState } from "react";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, { error: "" });
  return (
    <form action={action} className="space-y-4">
      {state?.error && <div className="flash flash-bad">{state.error}</div>}
      <div className="field">
        <label className="label">Username</label>
        <input name="username" className="input" autoComplete="username" required />
      </div>
      <div className="field">
        <label className="label">Password</label>
        <input name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}
