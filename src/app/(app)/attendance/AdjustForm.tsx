"use client";
import { useActionState } from "react";
import { adjustAttendance } from "./actions";

export function AdjustForm({ employees, workDate, labels }: { employees:{id:number;name:string}[]; workDate:string; labels:Record<string,string> }) {
  const [state, action, pending] = useActionState(adjustAttendance, null as any);
  return <form action={action} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
    {state?.error && <div className="sm:col-span-2 lg:col-span-5 bg-red-50 text-red-700 p-2 rounded text-sm">{state.error}</div>}
    {state?.ok && <div className="sm:col-span-2 lg:col-span-5 bg-green-50 text-green-700 p-2 rounded text-sm">{labels.saved}</div>}
    <input type="hidden" name="work_date" value={workDate} />
    <label className="block"><span className="text-sm text-[var(--muted)]">{labels.employee}</span><select name="employee_id" className="input mt-1">{employees.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    <label className="block"><span className="text-sm text-[var(--muted)]">{labels.check_in}</span><input name="check_in" type="time" className="input mt-1" /></label>
    <label className="block"><span className="text-sm text-[var(--muted)]">{labels.check_out}</span><input name="check_out" type="time" className="input mt-1" /></label>
    <div><button className="btn btn-primary w-full" disabled={pending}>{pending?"...":labels.save}</button></div>
  </form>;
}
