"use client";

import { useActionState, useState } from "react";
import { updateWebsiteOrderStatus, type UpdateWebsiteOrderStatusState } from "./actions";

export function WebsiteOrderStatusForm({
  id,
  status,
  statuses,
  labels,
  saveLabel,
}: {
  id: number;
  status: string;
  statuses: readonly string[];
  labels: string[];
  saveLabel: string;
}) {
  const [state, action, pending] = useActionState<UpdateWebsiteOrderStatusState, FormData>(
    updateWebsiteOrderStatus,
    null,
  );
  const [selectedStatus, setSelectedStatus] = useState(status);

  return <form action={action} className="flex flex-wrap items-start gap-2">
    <input type="hidden" name="id" value={id} />
    <select name="fulfillmentStatus" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)} className="select w-auto min-w-40">
      {statuses.map((value, index) => <option key={value} value={value}>{labels[index]}</option>)}
    </select>
    <button className="btn btn-primary" disabled={pending}>{pending ? "..." : saveLabel}</button>
    {state?.error && <span className="basis-full text-sm text-red-600" role="alert">{state.error}</span>}
    {state?.ok && <span className="basis-full text-sm text-green-700" role="status">{state.ok}</span>}
  </form>;
}
