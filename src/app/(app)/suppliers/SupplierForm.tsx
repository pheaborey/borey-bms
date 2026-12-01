"use client";
import { useActionState } from "react"; import { saveSupplier } from "./actions"; import Link from "next/link";
export function SupplierForm({initial}:{initial?:any}){
  const [state,action,pending]=useActionState(saveSupplier,{error:""});
  return <form action={action} className="card p-6 max-w-3xl">{state?.error&&<div className="flash flash-bad">{state.error}</div>}{initial?.id&&<input type="hidden" name="id" value={initial.id}/>}
  <div className="grid sm:grid-cols-2 gap-4"><div className="field"><label className="label">Name *</label><input name="name" defaultValue={initial?.name||""} className="input" required/></div><div className="field"><label className="label">Phone</label><input name="phone" defaultValue={initial?.phone||""} className="input"/></div><div className="field"><label className="label">Email</label><input name="email" defaultValue={initial?.email||""} className="input"/></div><div className="field"><label className="label">Company</label><input name="company" defaultValue={initial?.company||""} className="input"/></div></div>
  <div className="field"><label className="label">Address</label><textarea name="address" defaultValue={initial?.address||""} className="textarea" rows={2}/></div>
  <div className="field"><label className="label">Notes</label><textarea name="notes" defaultValue={initial?.notes||""} className="textarea" rows={2}/></div>
  <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save"}</button><Link href="/suppliers" className="btn">Cancel</Link></div></form>;
}
