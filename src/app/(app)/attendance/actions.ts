"use server";
import { db } from "@/lib/db";
import { attendance, employees } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser, getSettings } from "@/lib/server";
import { revalidatePath } from "next/cache";

function clock() { return new Date().toTimeString().slice(0,5); }
function validTime(s:string){ return /^\d{2}:\d{2}$/.test(s); }

export async function markAttendance(formData: FormData) {
  await requireUser("attendance", true);
  const { user } = await requireUser("attendance", true);
  const employeeId = Number(formData.get("employee_id")||0);
  const workDate = String(formData.get("work_date")||"").slice(0,10);
  const action = String(formData.get("action")||"");
  const back = `/attendance?date=${workDate}`;
  const s = await getSettings(user.storeId);
  const [emp] = await db().select({id:employees.id}).from(employees).where(and(eq(employees.id,employeeId), eq(employees.storeId,user.storeId)));
  if (!emp) { revalidatePath(back); return; }
  const [existing] = await db().select().from(attendance).where(and(eq(attendance.storeId,user.storeId), eq(attendance.employeeId,employeeId), eq(attendance.workDate,workDate)));
  if (action === "in") {
    if (existing?.checkIn && !existing?.checkOut && ["present","late"].includes(existing.status)) { revalidatePath(back); return; }
    const status = clock() > (s.work_start || "09:00") ? "late" : "present";
    await db().insert(attendance).values({ storeId:user.storeId, employeeId, workDate, checkIn: clock(), checkOut: null, status, note:"" })
      .onConflictDoUpdate({ target:[attendance.storeId, attendance.employeeId, attendance.workDate], set:{ checkIn: clock(), checkOut: null, status } });
  } else if (action === "out") {
    if (!existing?.checkIn || existing?.checkOut) { revalidatePath(back); return; }
    await db().update(attendance).set({ checkOut: clock() }).where(and(eq(attendance.storeId,user.storeId), eq(attendance.employeeId,employeeId), eq(attendance.workDate,workDate)));
  } else if (action === "absent" || action === "leave") {
    await db().insert(attendance).values({ storeId:user.storeId, employeeId, workDate, checkIn:null, checkOut:null, status:action, note:"" })
      .onConflictDoUpdate({ target:[attendance.storeId, attendance.employeeId, attendance.workDate], set:{ checkIn:null, checkOut:null, status:action } });
  }
  revalidatePath(back); revalidatePath("/attendance");
}

export async function adjustAttendance(_: any, formData: FormData) {
  const { user } = await requireUser("attendance_adjust", true);
  const employeeId = Number(formData.get("employee_id")||0);
  const workDate = String(formData.get("work_date")||"").slice(0,10);
  const checkIn = String(formData.get("check_in")||"").trim();
  const checkOut = String(formData.get("check_out")||"").trim();
  if ((checkIn && !validTime(checkIn)) || (checkOut && !validTime(checkOut))) return { error: "Invalid time." };
  if (checkOut && !checkIn) return { error: "Check-in required." };
  if (checkIn && checkOut && checkOut < checkIn) return { error: "Check-out must be after check-in." };
  const s = await getSettings(user.storeId);
  const status = checkIn ? (checkIn > (s.work_start||"09:00") ? "late" : "present") : "absent";
  await db().insert(attendance).values({ storeId:user.storeId, employeeId, workDate, checkIn: checkIn||null, checkOut: checkOut||null, status, note:"" })
    .onConflictDoUpdate({ target:[attendance.storeId, attendance.employeeId, attendance.workDate], set:{ checkIn: checkIn||null, checkOut: checkOut||null, status } });
  revalidatePath(`/attendance?date=${workDate}`); revalidatePath("/attendance");
  return { ok: true };
}
