"use client";
import { useActionState } from "react";
import { saveUser } from "./actions";

type Values = { id?:number; fullName:string; username:string; email:string; role:string; active:boolean };
export function UserForm({ values, labels }: { values: Values; labels: Record<string,string> }) {
  const [state, action, pending] = useActionState(saveUser, null as any);
  const l = labels;
  return <form action={action} className="card p-6 max-w-2xl space-y-4">
    {state?.error && <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{state.error}</div>}
    <input type="hidden" name="id" value={values.id||0} />
    <div className="grid sm:grid-cols-2 gap-4">
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.full_name}</span><input name="full_name" defaultValue={values.fullName} required className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.username}</span><input name="username" defaultValue={values.username} required className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.email}</span><input name="email" type="email" defaultValue={values.email} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.role}</span><select name="role" defaultValue={values.role} className="input mt-1">{["admin","manager","cashier","staff"].map(r=><option key={r} value={r}>{l[r]||r}</option>)}</select></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.password}{values.id?` (${l.leave_blank})`:""}</span><input name="password" type="password" className="input mt-1" minLength={values.id?undefined:8} /></label>
      <label className="flex items-center gap-2 mt-6"><input type="checkbox" name="active" value="1" defaultChecked={values.active} /><span className="text-sm">{l.active}</span></label>
    </div>
    <button className="btn btn-primary" disabled={pending}>{pending?"...":l.save}</button>
  </form>;
}
