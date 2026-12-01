"use client";
import { useActionState } from "react"; import { saveProduct } from "./actions"; import Link from "next/link";
export function ProductForm({ initial, cats }: { initial?: any; cats: any[] }) {
  const [state, action, pending] = useActionState(saveProduct, { error: "" });
  return <form action={action} className="card p-6 max-w-4xl" encType="multipart/form-data">
    {state?.error && <div className="flash flash-bad">{state.error}</div>}
    {initial?.id && <input type="hidden" name="id" value={initial.id} />}
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="field"><label className="label">Name *</label><input name="name" defaultValue={initial?.name||""} className="input" required/></div>
      <div className="field"><label className="label">SKU</label><input name="sku" defaultValue={initial?.sku||""} className="input"/></div>
      <div className="field"><label className="label">Category</label><select name="category_id" defaultValue={initial?.categoryId||""} className="select"><option value="">None</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="field"><label className="label">Unit</label><input name="unit" defaultValue={initial?.unit||"pcs"} className="input"/></div>
      <div className="field"><label className="label">Cost</label><input name="cost" type="number" step="0.01" min="0" defaultValue={initial?.cost??0} className="input"/></div>
      <div className="field"><label className="label">Price</label><input name="price" type="number" step="0.01" min="0" defaultValue={initial?.price??0} className="input"/></div>
      <div className="field"><label className="label">Reorder level</label><input name="reorder_level" type="number" step="0.01" min="0" defaultValue={initial?.reorderLevel??5} className="input"/></div>
      {!initial?.id && <div className="field"><label className="label">Opening stock</label><input name="opening_stock" type="number" step="0.01" min="0" defaultValue={0} className="input"/></div>}
    </div>
    <div className="field"><label className="label">Description</label><textarea name="description" defaultValue={initial?.description||""} className="textarea" rows={3}/></div>
    <div className="field"><label className="label">Product image</label>{initial?.imageMime && <div className="mb-2"><img src={`/api/products/${initial.id}/image`} alt="" className="h-24 rounded-lg border border-[var(--border)]"/></div>}<input name="product_image" type="file" accept="image/png,image/jpeg,image/webp" className="input" />{initial?.imageMime && <label className="text-sm flex gap-2 mt-2"><input type="checkbox" name="remove_product_image" value="1"/>Remove current image</label>}</div>
    <label className="flex gap-2 items-center mb-4 text-sm"><input type="checkbox" name="active" value="1" defaultChecked={initial ? !!initial.active : true}/>Active</label>
    <div className="flex gap-2"><button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save"}</button><Link href="/products" className="btn">Cancel</Link></div>
  </form>;
}
