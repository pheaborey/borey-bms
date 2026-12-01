"use client";
import { useActionState } from "react";
import { createStore } from "./actions";

export function CreateStoreForm({ labels }: { labels: Record<string,string> }) {
  const [state, action, pending] = useActionState(createStore, null as any);
  return <form action={action} className="flex flex-wrap gap-3 items-end">
    {state?.error && <div className="w-full bg-red-50 text-red-700 p-3 rounded-lg text-sm">{state.error}</div>}
    {state?.ok && <div className="w-full bg-green-50 text-green-700 p-3 rounded-lg text-sm">{labels.created}</div>}
    <label className="block"><span className="text-sm text-[var(--muted)]">{labels.name}</span><input name="name" required maxLength={80} className="input mt-1" /></label>
    <button className="btn btn-primary" disabled={pending}>{pending?"...":labels.create}</button>
  </form>;
}
