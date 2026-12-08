"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { isAccountStatus, setAccountStatus as apply } from "@/lib/accounts";
import { approveApplication, rejectApplication, type DecisionResult } from "@/lib/tenant-applications";

export async function setAccountStatus(form: FormData) {
  const admin = await requireAdminPage();
  const id = Number(form.get("id"));
  const status = String(form.get("status") ?? "");
  if (!Number.isInteger(id) || id <= 0 || !isAccountStatus(status)) return;

  await apply(admin, id, status);
  revalidatePath("/admin/accounts");
}

const WHY: Record<string, string> = {
  "not-found": "That request no longer exists.",
  "already-answered": "That request was already handled.",
  "not-a-visitor": "That person is no longer a visitor.",
  "has-active-pass": "That visitor still has an active gatepass. Try again once it ends.",
};

function done(result: DecisionResult, success: string): never {
  revalidatePath("/admin/accounts");
  const msg = result.ok ? success : (WHY[result.reason] ?? "Something went wrong.");
  redirect(`/admin/accounts?${result.ok ? "ok" : "err"}=${encodeURIComponent(msg)}`);
}

const requestIdOf = (form: FormData) => {
  const id = Number(form.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
};

export async function approveTenantRequest(form: FormData) {
  const admin = await requireAdminPage();
  const id = requestIdOf(form);
  if (!id) redirect("/admin/accounts?err=" + encodeURIComponent("Invalid request."));
  done(await approveApplication(admin, id), "Approved. They are now a tenant.");
}

export async function rejectTenantRequest(form: FormData) {
  const admin = await requireAdminPage();
  const id = requestIdOf(form);
  if (!id) redirect("/admin/accounts?err=" + encodeURIComponent("Invalid request."));
  const note = String(form.get("note") ?? "").trim().slice(0, 300);
  done(await rejectApplication(admin, id, note || undefined), "Rejected.");
}
