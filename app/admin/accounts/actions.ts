"use server";
import { revalidatePath } from "next/cache";
import { requireAdminPage } from "@/lib/auth";
import { isAccountStatus, setAccountStatus as apply } from "@/lib/accounts";

export async function setAccountStatus(form: FormData) {
  const admin = await requireAdminPage();
  const id = Number(form.get("id"));
  const status = String(form.get("status") ?? "");
  if (!Number.isInteger(id) || id <= 0 || !isAccountStatus(status)) return;

  await apply(admin, id, status);
  revalidatePath("/admin/accounts");
}
