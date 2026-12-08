"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPage } from "@/lib/auth";
import { previewPass, scanPass, type ScanOutcome, type ScanPreview } from "@/lib/scan";

const clean = (code: string) => String(code ?? "").trim().slice(0, 64);

// Looks the code up and says whether this would be a first entry. Records nothing.
export async function checkCode(code: string): Promise<ScanPreview> {
  await requireAdminPage();
  const c = clean(code);
  if (!c) return { ok: false, reason: "invalid" };
  return previewPass(c);
}

// `confirmed` means the admin looked at the ID and let the visitor in. The server refuses
// to record a first entry without it; exits and re-entries do not need it.
export async function recordEntry(code: string, confirmed: boolean): Promise<ScanOutcome> {
  const admin = await requireAdminPage();
  const c = clean(code);
  if (!c) return { ok: false, reason: "invalid" };
  const result = await scanPass(admin, c, confirmed === true);
  if (result.ok) revalidatePath("/admin/grant-access");
  return result;
}
