"use client";
import { useActionState } from "react";
import { voidSale } from "./actions";

export function VoidSaleButton({ id, label }: { id: number; label: string }) {
  const [state, action, pending] = useActionState<{ error?: string; ok?: boolean } | null, FormData>(voidSale, null);
  return <form action={action}>
    <input type="hidden" name="id" value={id} />
    <button className="btn btn-danger" disabled={pending} onClick={(e) => { if (!confirm("Void this sale? Stock will be restored.")) e.preventDefault(); }}>{pending ? "..." : label}</button>
    {state?.error && <span className="text-red-500 text-sm ml-2">{state.error}</span>}
  </form>;
}
