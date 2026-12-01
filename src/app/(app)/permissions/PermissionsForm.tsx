"use client";
import { useActionState } from "react";
import { savePermissions } from "./actions";

type Row = { key: string; label: string; access: Record<string,{view:boolean;write:boolean}> };
type Group = { group: string; items: Row[] };
export function PermissionsForm({ groups, roles, labels }: { groups: Group[]; roles: string[]; labels: Record<string,string> }) {
  const [state, action, pending] = useActionState(savePermissions, null as any);
  return <form action={action} className="space-y-6">
    {state?.ok && <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">{labels.saved}</div>}
    {groups.map(g => <div key={g.group} className="card overflow-hidden">
      <div className="p-4 border-b border-[var(--border)] font-medium">{labels[g.group]||g.group}</div>
      <div className="table-wrap"><table><thead><tr><th>{labels.permission}</th>{roles.map(r=><th key={r} className="text-center">{labels[r]||r}</th>)}</tr></thead><tbody>
        {g.items.map(item => <tr key={item.key}><td className="font-medium">{labels[item.key]||item.key}</td>{roles.map(r => <td key={r} className="text-center"><div className="flex justify-center gap-3 text-sm">
          <label className="flex items-center gap-1"><input type="checkbox" name={`perm__${r}__${item.key}__view`} value="1" defaultChecked={item.access[r]?.view} />{labels.view}</label>
          <label className="flex items-center gap-1"><input type="checkbox" name={`perm__${r}__${item.key}__write`} value="1" defaultChecked={item.access[r]?.write} />{labels.write}</label>
        </div></td>)}</tr>)}
      </tbody></table></div>
    </div>)}
    <button className="btn btn-primary" disabled={pending}>{pending?"...":labels.save}</button>
  </form>;
}
