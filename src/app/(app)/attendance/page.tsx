import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { employees, attendance } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { markAttendance } from "./actions";
import { AdjustForm } from "./AdjustForm";

export const dynamic = "force-dynamic";

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { user, t } = await requireUser("attendance");
  const sp = await searchParams;
  const workDate = /^\d{4}-\d{2}-\d{2}$/.test(sp.date||"") ? sp.date! : new Date().toISOString().slice(0,10);
  const emps = await db().select().from(employees).where(and(eq(employees.storeId, user.storeId))).orderBy(employees.fullName);
  const attRows = await db().select().from(attendance).where(and(eq(attendance.storeId, user.storeId), eq(attendance.workDate, workDate)));
  const attMap = new Map(attRows.map(a => [a.employeeId, a]));
  const canAdjust = user.role === "admin" || user.perms?.attendance_adjust?.write;
  const statusBadge = (s?:string) => !s ? "badge" : s==="present"||s==="late" ? "badge-ok" : s==="leave" ? "badge-warn" : "badge-bad";
  return <div>
    <PageHeader title={t("attendance")} subtitle={t("attendance_sub")} />
    <div className="card p-4 mb-6 flex flex-wrap gap-3 items-end">
      <form className="flex gap-2 items-end"><label className="block"><span className="text-sm text-[var(--muted)]">{t("date")}</span><input type="date" name="date" defaultValue={workDate} className="input mt-1" /></label><button className="btn btn-primary">{t("apply")}</button></form>
      <a href={`/reports/export?type=attendance&start=${workDate}&end=${workDate}`} className="btn btn-ghost ml-auto">{t("export_csv")}</a>
    </div>
    {canAdjust && <div className="card p-4 mb-6"><h2 className="font-medium mb-3">{t("adjust_attendance")}</h2><AdjustForm employees={emps.map(e=>({id:e.id,name:e.fullName}))} workDate={workDate} labels={{employee:t("employee"),check_in:t("check_in"),check_out:t("check_out"),save:t("save"),saved:t("saved")}} /></div>}
    <div className="card"><div className="table-wrap"><table><thead><tr><th>{t("employee")}</th><th>{t("department")}</th><th>{t("check_in")}</th><th>{t("check_out")}</th><th>{t("status")}</th><th></th></tr></thead><tbody>
      {emps.filter(e=>e.status!=="inactive").map(e => { const a = attMap.get(e.id); return <tr key={e.id}>
        <td className="font-medium">{e.fullName}</td><td>{e.department||"—"}</td><td>{a?.checkIn||"—"}</td><td>{a?.checkOut||"—"}</td>
        <td><span className={`badge ${statusBadge(a?.status)}`}>{t(a?.status || "not_marked")}</span></td>
        <td><div className="flex flex-wrap gap-1 justify-end">
          {(["in","out","absent","leave"] as const).map(act => <form key={act} action={markAttendance}><input type="hidden" name="employee_id" value={e.id}/><input type="hidden" name="work_date" value={workDate}/><input type="hidden" name="action" value={act}/><button className="btn btn-ghost text-xs px-2 py-1">{t(act==="in"?"check_in":act==="out"?"check_out":act)}</button></form>)}
        </div></td>
      </tr>; })}
      {!emps.length && <tr><td colSpan={6} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
    </tbody></table></div></div>
  </div>;
}
