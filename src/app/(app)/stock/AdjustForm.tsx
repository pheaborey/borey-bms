"use client";
import { useActionState } from "react";
import { adjustStock } from "./actions";

type Labels = { product:string; direction:string; stock_in:string; stock_out:string; qty:string; reason:string; save:string; saved:string };
export function AdjustForm({ products, labels: l }: { products: { id: number; name: string; sku: string; stock: number }[]; labels: Labels }) {
  const [state, action, pending] = useActionState(adjustStock, null as any);
  return <form action={action} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
    <label className="block"><span className="text-sm text-[var(--muted)]">{l.product}</span>
      <select name="product_id" className="input mt-1" required>{products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select>
    </label>
    <label className="block"><span className="text-sm text-[var(--muted)]">{l.direction}</span>
      <select name="direction" className="input mt-1"><option value="in">{l.stock_in}</option><option value="out">{l.stock_out}</option></select>
    </label>
    <label className="block"><span className="text-sm text-[var(--muted)]">{l.qty}</span><input name="qty" type="number" step="any" min="0.0001" required className="input mt-1" /></label>
    <label className="block"><span className="text-sm text-[var(--muted)]">{l.reason}</span><input name="note" required className="input mt-1" /></label>
    <div><button className="btn btn-primary w-full" disabled={pending}>{pending?"...":l.save}</button>{state?.error && <div className="text-red-500 text-xs mt-1">{state.error}</div>}{state?.ok && <div className="text-green-600 text-xs mt-1">{l.saved}</div>}</div>
  </form>;
}
