"use client";
import { useActionState } from "react";
import { restoreBackup } from "./actions";

export function RestoreForm({ labels }: { labels: Record<string,string> }) {
  const [state, action, pending] = useActionState(restoreBackup, null as any);
  return <form action={action} className="space-y-3">
    {state?.error && <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{state.error}</div>}
    {state?.ok && <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">{labels.restored}</div>}
    <input type="file" name="backup_file" accept=".json,application/json" className="input" required />
    <button className="btn btn-danger" disabled={pending} onClick={e=>{if(!confirm(labels.confirm)) e.preventDefault();}}>{pending?"...":labels.restore}</button>
  </form>;
}
