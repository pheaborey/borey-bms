"use client";
import { useActionState } from "react";
import { saveSettings } from "./actions";

export function SettingsForm({ settings }: { settings: Record<string,string> }) {
  const [state, action, pending] = useActionState(saveSettings, {} as { error?: string; ok?: string });
  const s = settings;
  return <form action={action} className="space-y-6 max-w-4xl">
    {state?.error && <div className="flash flash-bad">{state.error}</div>}
    {state?.ok && <div className="flash flash-ok">{state.ok}</div>}
    <section className="card p-6"><h2 className="font-semibold mb-4">Company profile</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="field sm:col-span-2"><label className="label">Company name *</label><input name="company_name" defaultValue={s.company_name} className="input" required/></div>
        <div className="field sm:col-span-2"><label className="label">Address</label><input name="company_address" defaultValue={s.company_address} className="input"/></div>
        <div className="field"><label className="label">Phone</label><input name="company_phone" defaultValue={s.company_phone} className="input"/></div>
        <div className="field"><label className="label">Email</label><input name="company_email" defaultValue={s.company_email} className="input"/></div>
        <div className="field"><label className="label">Tax rate %</label><input name="tax_rate" type="number" step="0.01" min="0" max="100" defaultValue={s.tax_rate} className="input"/></div>
      </div>
    </section>
    <section className="card p-6"><h2 className="font-semibold mb-4">System</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="field"><label className="label">Language</label><select name="language" defaultValue={s.language} className="select"><option value="en">English</option><option value="km">Khmer</option><option value="vi">Vietnamese</option><option value="fr">French</option></select></div>
        <div className="field"><label className="label">Theme</label><select name="theme" defaultValue={s.theme} className="select"><option value="light">Light</option><option value="dark">Dark</option></select></div>
        <div className="field"><label className="label">Currency</label><select name="currency" defaultValue={s.currency} className="select"><option value="USD">USD</option><option value="EUR">EUR</option><option value="VND">VND</option><option value="KHR">KHR</option></select></div>
      </div>
    </section>
    <section className="card p-6"><h2 className="font-semibold mb-4">Attendance schedule</h2>
      <div className="grid sm:grid-cols-4 gap-4">
        <div className="field"><label className="label">Work start</label><input name="work_start" type="time" defaultValue={s.work_start} className="input"/></div>
        <div className="field"><label className="label">Work end</label><input name="work_end" type="time" defaultValue={s.work_end} className="input"/></div>
        <div className="field"><label className="label">Break start</label><input name="break_start" type="time" defaultValue={s.break_start} className="input"/></div>
        <div className="field"><label className="label">Break end</label><input name="break_end" type="time" defaultValue={s.break_end} className="input"/></div>
      </div>
    </section>
    <button className="btn btn-primary" disabled={pending}>{pending?"Saving...":"Save settings"}</button>
  </form>;
}
