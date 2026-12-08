import "server-only";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { archives, entryLog, gatePass } from "@/db/schema";
import type { Profile } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { readRequests } from "@/lib/requests";

// One finished gatepass, from either side. `r…` ids are expired passes whose request
// still exists; `a…` ids come from the archives table once the request was cleaned up.
export type HistoryDto = {
  id: string;
  visitorName: string;
  hostName: string;
  unitNo: string | null;
  purpose: string | null;
  visitDate: string | null;
  requestedAt: string | null;
  respondedAt: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  firstEntry: string | null;
  lastExit: string | null;
  visitorContact: string | null;
};

const LIMIT = 500;

const iso = (d: Date | null | undefined) => d?.toISOString() ?? null;

// Every expired gatepass the viewer was part of: visitors see the ones they were granted,
// tenants the ones they granted. Newest first.
export async function readHistory(viewer: Profile): Promise<HistoryDto[]> {
  const now = new Date();

  const live = (await readRequests(viewer)).filter(
    (r) => r.status === "approved" && r.pass && new Date(r.pass.expiresAt) <= now,
  );

  const visits = new Map<string, { first: Date | null; last: Date | null }>();
  if (live.length > 0) {
    const rows = await db
      .select({
        code: gatePass.code,
        first: sql<Date | null>`min(${entryLog.dateEnter})`.mapWith(entryLog.dateEnter),
        last: sql<Date | null>`max(${entryLog.dateExit})`.mapWith(entryLog.dateExit),
      })
      .from(entryLog)
      .innerJoin(gatePass, eq(gatePass.passId, entryLog.passId))
      .where(inArray(gatePass.code, live.map((r) => r.pass!.code)))
      .groupBy(gatePass.code);
    for (const r of rows) visits.set(r.code, { first: r.first, last: r.last });
  }

  const liveItems = live.map((r) => {
    const v = visits.get(r.pass!.code);
    return {
      sort: new Date(r.pass!.startsAt).getTime(),
      item: {
        id: `r${r.id}`,
        visitorName: r.visitorName,
        hostName: r.hostName,
        unitNo: r.unitNo,
        purpose: r.purpose || null,
        visitDate: r.visitDate,
        requestedAt: r.requestedAt,
        respondedAt: r.respondedAt,
        startsAt: r.pass!.startsAt,
        expiresAt: r.pass!.expiresAt,
        firstEntry: iso(v?.first),
        lastExit: iso(v?.last),
        visitorContact: r.visitorContact ?? null,
      } satisfies HistoryDto,
    };
  });

  const archived = await db
    .select()
    .from(archives)
    .where(viewer.role === "visitor" ? eq(archives.visitorId, viewer.userId) : eq(archives.hostId, viewer.userId))
    .orderBy(desc(archives.archivedAt))
    .limit(LIMIT);

  const archivedItems = archived.map((a) => ({
    sort: (a.passStartsAt ?? a.dateEnter ?? a.archivedAt).getTime(),
    item: {
      id: `a${a.logId}`,
      visitorName: a.visitorName ?? "Unknown visitor",
      hostName: a.hostName ?? "Unknown host",
      unitNo: a.unitVisited,
      purpose: a.visitPurpose,
      visitDate: a.visitDate ?? (a.dateEnter ? todayKey(a.dateEnter) : todayKey(a.archivedAt)),
      requestedAt: iso(a.requestedAt),
      respondedAt: iso(a.respondedAt),
      startsAt: iso(a.passStartsAt),
      expiresAt: iso(a.passExpiresAt),
      firstEntry: iso(a.dateEnter),
      lastExit: iso(a.dateExit),
      visitorContact: viewer.role === "tenant" ? a.contact : null,
    } satisfies HistoryDto,
  }));

  return [...liveItems, ...archivedItems].sort((x, y) => y.sort - x.sort).map((x) => x.item);
}
