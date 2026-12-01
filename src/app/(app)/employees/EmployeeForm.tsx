"use client";
import { useActionState } from "react";
import { saveEmployee } from "./actions";

type V = { id?:number; fullName:string; phone:string; email:string; department:string; position:string; salary:number; hireDate:string; status:string };
export function EmployeeForm({ values:v, labels:l }: { values:V; labels:Record<string,string> }) {
  const [state, action, pending] = useActionState(saveEmployee, null as any);
  return <form action={action} className="card p-6 max-w-2xl space-y-4">
    {state?.error && <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{state.error}</div>}
    <input type="hidden" name="id" value={v.id||0} />
    <div className="grid sm:grid-cols-2 gap-4">
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.full_name}</span><input name="full_name" defaultValue={v.fullName} required className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.phone}</span><input name="phone" defaultValue={v.phone} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.email}</span><input name="email" type="email" defaultValue={v.email} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.department}</span><input name="department" defaultValue={v.department} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.position}</span><input name="position" defaultValue={v.position} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.salary}</span><input name="salary" type="number" step="any" defaultValue={v.salary} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.hire_date}</span><input name="hire_date" type="date" defaultValue={v.hireDate} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{l.status}</span><select name="status" defaultValue={v.status} className="input mt-1"><option value="active">{l.active}</option><option value="inactive">{l.inactive}</option></select></label>
    </div>
    <button className="btn btn-primary" disabled={pending}>{pending?"...":l.save}</button>
  </form>;
}
