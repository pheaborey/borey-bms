"use client";
import { useActionState } from "react";
import { saveCategory } from "./actions";
import Link from "next/link";

export function CategoryForm({ initial }: { initial?: any }) {
  const [state, action, pending] = useActionState(saveCategory, { error: "" });
  return <form action={action} className="card p-6 max-w-2xl">
    {state?.error && <div className="flash flash-bad">{state.error}</div>}
    {initial?.id && <input type="hidden" name="id" value={initial.id} />}
    <div className="field"><label className="label">Name *</label><input name="name" defaultValue={initial?.name||""} className="input" required /></div>
    <div className="field"><label className="label">Description</label><textarea name="description" defaultValue={initial?.description||""} className="textarea" rows={3} /></div>
    <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save"}</button><Link href="/categories" className="btn">Cancel</Link></div>
  </form>;
}
