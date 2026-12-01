"use client";
import { useActionState } from "react";
import { receivePurchase, cancelPurchase } from "../actions";

export function ReceiveButton({ id, label }: { id:number; label:string }) {
  const [state, action, pending] = useActionState(receivePurchase, null as any);
  return <form action={action}><input type="hidden" name="id" value={id} /><button className="btn btn-primary" disabled={pending}>{pending?"...":label}</button>{state?.error && <span className="text-red-500 text-sm ml-2">{state.error}</span>}</form>;
}
export function CancelPoButton({ id, label }: { id:number; label:string }) {
  const [state, action, pending] = useActionState(cancelPurchase, null as any);
  return <form action={action}><input type="hidden" name="id" value={id} /><button className="btn btn-danger" disabled={pending} onClick={e=>{if(!confirm("Cancel this purchase order?")) e.preventDefault();}}>{pending?"...":label}</button>{state?.error && <span className="text-red-500 text-sm ml-2">{state.error}</span>}</form>;
}
