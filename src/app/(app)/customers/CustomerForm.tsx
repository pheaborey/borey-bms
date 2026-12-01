"use client";
import { useActionState } from "react"; import { saveCustomer } from "./actions"; import Link from "next/link";
export function CustomerForm({ initial }: { initial?: any }) {
  const [state, action, pending] = useActionState(saveCustomer, { error: "" });
  const f = (name: string, label: string, type="text", req=false) => <div className="field"><label className="label">{label}{req?" *":""}</label><input name={name} type={type} defaultValue={initial?.[name]||""} className="input" required={req}/></div>;
  return <form action={action} className="card p-6 max-w-3xl">{state?.error && <div className="flash flash-bad">{state.error}</div>}{initial?.id && <input type="hidden" name="id" value={initial.id}/>}
    <div className="grid sm:grid-cols-2 gap-4">{f("name","Name","text",true)}{f("phone","Phone")}{f("email","Email","email")}{f("company","Company")}</div>
    <div className="field"><label className="label">Address</label><textarea name="address" defaultValue={initial?.address||""} className="textarea" rows={2}/></div>
    <div className="field"><label className="label">Notes</label><textarea name="notes" defaultValue={initial?.notes||""} className="textarea" rows={2}/></div>
    <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save"}</button><Link href="/customers" className="btn">Cancel</Link></div>
  </form>;
}
