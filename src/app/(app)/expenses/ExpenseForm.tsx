"use client";
import { useActionState } from "react"; import { saveExpense } from "./actions"; import Link from "next/link";
const CATS = ["rent","utilities","transport","supplies","wages","maintenance","other"];
export function ExpenseForm({initial}:{initial?:any}){
  const [state,action,pending]=useActionState(saveExpense,{error:""});
  return <form action={action} className="card p-6 max-w-2xl">{state?.error&&<div className="flash flash-bad">{state.error}</div>}{initial?.id&&<input type="hidden" name="id" value={initial.id}/>}
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="field"><label className="label">Category</label><select name="category" defaultValue={initial?.category||"supplies"} className="select">{CATS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
      <div className="field"><label className="label">Amount *</label><input name="amount" type="number" step="0.01" min="0" defaultValue={initial?.amount??""} className="input" required/></div>
      <div className="field"><label className="label">Date</label><input name="expense_date" type="date" defaultValue={initial?.expenseDate||new Date().toISOString().slice(0,10)} className="input"/></div>
    </div>
    <div className="field"><label className="label">Note</label><textarea name="note" defaultValue={initial?.note||""} className="textarea" rows={3}/></div>
    <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save"}</button><Link href="/expenses" className="btn">Cancel</Link></div>
  </form>;
}
