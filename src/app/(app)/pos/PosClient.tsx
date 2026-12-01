"use client";
import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/format";

type Item = { id:number; name:string; sku:string; price:number; stock:number; category:string };
export function PosClient({ catalog, customers, taxRate, currency }: { catalog:Item[]; customers:any[]; taxRate:number; currency:string }) {
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [cart, setCart] = useState<any[]>([]);
  const [discount, setDiscount] = useState(0); const [method, setMethod] = useState("cash"); const [paid, setPaid] = useState(0); const [customerId, setCustomerId] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const cats = useMemo(()=>Array.from(new Set(catalog.map(c=>c.category).filter(Boolean))),[catalog]);
  const filtered = catalog.filter(p => (!cat || p.category===cat) && (!q || (p.name+" "+p.sku).toLowerCase().includes(q.toLowerCase())));
  const money = (v:number)=>formatMoney(v,currency);
  function add(p:Item){ if(p.stock<=0) return; setCart(c=>{ const f=c.find(x=>x.id===p.id); if(f){ if(f.qty+1>p.stock) return c; return c.map(x=>x.id===p.id?{...x,qty:x.qty+1}:x); } return [...c,{id:p.id,name:p.name,price:Number(p.price),stock:Number(p.stock),qty:1}]; }); }
  function setQty(id:number, qty:number){ setCart(c=>c.map(x=>x.id===id?{...x,qty:Math.max(1,Math.min(x.stock,qty||1))}:x)); }
  function remove(id:number){ setCart(c=>c.filter(x=>x.id!==id)); }
  const subtotal = cart.reduce((s,x)=>s+x.price*x.qty,0);
  const tax = Math.max(0, subtotal-discount)*taxRate/100;
  const total = Math.max(0, subtotal-discount)+tax;
  const change = method==="cash" ? Math.max(0, paid-total) : 0;

  async function checkout(){
    setErr(""); if(!cart.length){ setErr("Cart is empty"); return; }
    setBusy(true);
    const res = await fetch("/api/pos/checkout", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ lines: cart.map(x=>({product_id:x.id, qty:x.qty})), discount, paid: method==="cash"?paid:total, payment_method: method, customer_id: customerId||null }) });
    const data = await res.json(); setBusy(false);
    if(!data.ok){ setErr(data.error||"Error"); return; }
    window.location.href = data.url;
  }

  return <div className="grid lg:grid-cols-[1fr_380px] gap-6">
    <div className="card p-4">
      <div className="flex flex-col sm:flex-row gap-3 mb-4"><input className="input" placeholder="Search products..." value={q} onChange={e=>setQ(e.target.value)} />
        <div className="flex gap-2 flex-wrap">{<button className={`btn ${!cat?"btn-primary":""}`} onClick={()=>setCat("")}>All</button>}{cats.map(c=><button key={c} className={`btn ${cat===c?"btn-primary":""}`} onClick={()=>setCat(c)}>{c}</button>)}</div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map(p=><button key={p.id} className="text-left p-3 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] disabled:opacity-40" disabled={p.stock<=0} onClick={()=>add(p)}>
          <div className="text-xs text-[var(--muted)]">{p.sku}</div><div className="font-medium leading-tight my-1">{p.name}</div><div className="text-[var(--accent)] font-semibold">{money(Number(p.price))}</div><div className="text-xs text-[var(--muted)] mt-1">{p.stock} in stock</div>
        </button>)}
      </div>
    </div>
    <div className="card p-4 h-fit sticky top-4">
      <h2 className="font-semibold mb-3">Ticket</h2>
      <div className="field"><label className="label">Customer</label><select className="select" value={customerId} onChange={e=>setCustomerId(e.target.value)}><option value="">Walk-in</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="space-y-2 mb-4 max-h-64 overflow-auto">
        {cart.map(x=><div key={x.id} className="flex items-center gap-2 text-sm border-b border-[var(--border)] pb-2"><div className="flex-1 min-w-0"><div className="font-medium truncate">{x.name}</div><div className="text-[var(--muted)]">{money(x.price)}</div></div><input type="number" min={1} max={x.stock} value={x.qty} onChange={e=>setQty(x.id,Number(e.target.value))} className="input w-20" /><button className="text-[var(--danger)] px-2" onClick={()=>remove(x.id)}>×</button></div>)}
        {!cart.length && <div className="text-[var(--muted)] text-sm">Tap a product to start a ticket.</div>}
      </div>
      <div className="grid grid-cols-2 gap-3"><div className="field"><label className="label">Discount</label><input type="number" min={0} step="0.01" className="input" value={discount} onChange={e=>setDiscount(Number(e.target.value))}/></div>
      <div className="field"><label className="label">Payment</label><select className="select" value={method} onChange={e=>setMethod(e.target.value)}><option value="cash">Cash</option><option value="card">Card</option><option value="transfer">Transfer</option></select></div></div>
      {method==="cash" && <div className="field"><label className="label">Amount tendered</label><input type="number" min={0} step="0.01" className="input" value={paid} onChange={e=>setPaid(Number(e.target.value))}/></div>}
      <div className="text-sm space-y-1 border-t border-[var(--border)] pt-3 mb-3"><div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between"><span>Tax ({taxRate}%)</span><span>{money(tax)}</span></div><div className="flex justify-between font-semibold text-base"><span>Total</span><span>{money(total)}</span></div><div className="flex justify-between"><span>Change</span><span>{money(change)}</span></div></div>
      {err && <div className="flash flash-bad">{err}</div>}
      <button className="btn btn-primary btn-block" disabled={busy} onClick={checkout}>{busy?"Processing...":"Take payment"}</button>
    </div>
  </div>;
}
