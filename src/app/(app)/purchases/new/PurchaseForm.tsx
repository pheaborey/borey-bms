"use client";
import { useActionState, useState } from "react";
import { savePurchase } from "../actions";

type Prod = { id:number; name:string; sku:string; cost:number };
type Sup = { id:number; name:string };
type Labels = { supplier:string; date:string; notes:string; items:string; add_line:string; product:string; qty:string; cost:string; line_total:string; total:string; save:string; select:string };
export function PurchaseForm({ suppliers, products, labels: l, today }: { suppliers:Sup[]; products:Prod[]; labels:Labels; today:string }) {
  const [state, action, pending] = useActionState(savePurchase, null as any);
  const [lines, setLines] = useState([{product_id: products[0]?.id||0, qty:1, cost: products[0]?.cost||0}]);
  const setLine = (i:number, patch:any) => setLines(ls => ls.map((l,idx)=> idx===i?{...l,...patch}:l));
  const add = () => setLines(ls => [...ls, {product_id: products[0]?.id||0, qty:1, cost: products[0]?.cost||0}]);
  const remove = (i:number) => setLines(ls => ls.filter((_,idx)=>idx!==i));
  const total = lines.reduce((s,l)=>s + (Number(l.qty)||0)*(Number(l.cost)||0), 0);
  return <form action={action} className="space-y-6">
    {state?.error && <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{state.error}</div>}
    <div className="card p-4 grid sm:grid-cols-3 gap-4">
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.supplier}</span>
        <select name="supplier_id" className="input mt-1" required><option value="">{l.select}</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.date}</span><input name="order_date" type="date" defaultValue={today} className="input mt-1" /></label>
      <label className="block sm:col-span-1"><span className="text-sm text-[var(--muted)]">{l.notes}</span><input name="notes" className="input mt-1" /></label>
    </div>
    <div className="card">
      <div className="p-4 border-b border-[var(--border)] flex justify-between items-center"><span className="font-medium">{l.items}</span><button type="button" onClick={add} className="btn btn-ghost">{l.add_line}</button></div>
      <div className="table-wrap"><table><thead><tr><th>{l.product}</th><th>{l.qty}</th><th>{l.cost}</th><th className="text-right">{l.line_total}</th><th></th></tr></thead><tbody>
        {lines.map((l,i)=> <tr key={i}>
          <td><select name="product_id" className="input" value={l.product_id} onChange={e=>{const pid=Number(e.target.value); const p=products.find(x=>x.id===pid); setLine(i,{product_id:pid, cost:p?.cost??l.cost});}}>{products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></td>
          <td><input name="qty" type="number" step="any" min="0.0001" className="input w-28" value={l.qty} onChange={e=>setLine(i,{qty:e.target.value})} /></td>
          <td><input name="cost" type="number" step="any" min="0" className="input w-28" value={l.cost} onChange={e=>setLine(i,{cost:e.target.value})} /></td>
          <td className="text-right">{((Number(l.qty)||0)*(Number(l.cost)||0)).toFixed(2)}</td>
          <td className="text-right"><button type="button" onClick={()=>remove(i)} className="btn btn-ghost text-[var(--danger)]" disabled={lines.length===1}>×</button></td>
        </tr>)}
      </tbody></table></div>
      <div className="p-4 border-t border-[var(--border)] flex justify-end text-sm"><div className="font-semibold">{l.total}: {total.toFixed(2)}</div></div>
    </div>
    <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"...":l.save}</button></div>
  </form>;
}
