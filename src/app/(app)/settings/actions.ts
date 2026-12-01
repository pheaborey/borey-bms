"use server";
import { requireUser, setSetting } from "@/lib/server";
import { revalidatePath } from "next/cache";

export async function saveSettings(_: any, formData: FormData) {
  const { user } = await requireUser("settings", true);
  const keys = ["company_name","company_address","company_phone","company_email","tax_rate","language","theme","currency","work_start","work_end","break_start","break_end"];
  for (const k of keys) {
    const v = String(formData.get(k) ?? "").trim();
    if (k === "company_name" && !v) return { error: "Company name is required." };
    await setSetting(user.storeId, k, v);
  }
  revalidatePath("/"); return { ok: "Settings saved." };
}
