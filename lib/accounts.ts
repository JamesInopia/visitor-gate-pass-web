import "server-only";
import { and, asc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  ACCOUNT_STATUSES,
  ROLES,
  gatePass,
  users,
  visitorRequest,
  type AccountStatus,
  type Role,
} from "@/db/schema";
import type { Profile } from "./auth";
import { createAdminClient } from "./supabase/admin";

export const ACCOUNTS_PAGE_SIZE = 20;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export const isAccountStatus = (s: string): s is AccountStatus =>
  (ACCOUNT_STATUSES as readonly string[]).includes(s);

export const isRole = (s: string): s is Role =>
  (ROLES as readonly string[]).includes(s);

export async function listAccounts({
  q,
  role,
  status,
  page = 1,
}: {
  q?: string;
  role?: Role;
  status?: AccountStatus;
  page?: number;
}) {
  const term = q?.trim();
  const like = term ? `%${escapeLike(term)}%` : null;

  const filters: (SQL | undefined)[] = [
    like
      ? or(
          ilike(users.name, like),
          ilike(users.email, like),
          ilike(users.contact, like),
          ilike(users.unitNo, like),
        )
      : undefined,
    role ? eq(users.role, role) : undefined,
    status ? eq(users.status, status) : undefined,
  ];
  const where = and(...filters);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(users)
    .where(where);
  const pages = Math.max(1, Math.ceil(total / ACCOUNTS_PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);

  const rows = await db
    .select({
      userId: users.userId,
      name: users.name,
      role: users.role,
      email: users.email,
      contact: users.contact,
      unitNo: users.unitNo,
      status: users.status,
    })
    .from(users)
    .where(where)
    .orderBy(asc(users.name), asc(users.userId))
    .limit(ACCOUNTS_PAGE_SIZE)
    .offset((current - 1) * ACCOUNTS_PAGE_SIZE);

  return { rows, total, page: current, pages };
}

export type StatusResult =
  | { ok: true }
  | { ok: false; reason: "not-found" | "is-admin" | "is-self" | "unchanged" };

// equivalent to 100 years
const BAN_FOREVER = "876000h";

export async function setAccountStatus(
  admin: Profile,
  userId: number,
  status: AccountStatus,
): Promise<StatusResult> {
  if (userId === admin.userId) return { ok: false, reason: "is-self" };

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.userId, userId));
  if (!target) return { ok: false, reason: "not-found" };
  if (target.role === "admin") return { ok: false, reason: "is-admin" };
  if (target.status === status) return { ok: false, reason: "unchanged" };

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ status, statusChangedAt: new Date() })
      .where(eq(users.userId, userId));

    if (status === "active") return;

    const theirs = tx
      .select({ id: visitorRequest.requestId })
      .from(visitorRequest)
      .where(eq(visitorRequest.visitorId, userId));

    await tx
      .update(gatePass)
      .set({ status: "revoked" })
      .where(
        and(eq(gatePass.status, "active"), inArray(gatePass.requestId, theirs)),
      );
  });

  if (target.authId) {
    const { error } = await createAdminClient().auth.admin.updateUserById(
      target.authId,
      { ban_duration: status === "active" ? "none" : BAN_FOREVER },
    );
    if (error) throw error;
  }

  return { ok: true };
}
