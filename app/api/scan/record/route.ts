import { NextResponse } from "next/server";
import * as z from "zod";
import { getProfile } from "@/lib/auth";
import { fail } from "@/lib/http";
import { scanPass } from "@/lib/scan";

const RecordSchema = z.object({
  code: z.string().trim().min(1).max(64),
  confirmed: z.boolean().optional(),
});

// Records an Enter or Exit for a gatepass. A first entry needs `confirmed: true`
// (the admin checked the visitor's ID); otherwise the server answers 409 needs_review.
// (/api/scan/preview looks a pass up without recording anything.)
export async function POST(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "admin") return fail(403);

  const parsed = RecordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Send the gatepass code.");

  const result = await scanPass(profile, parsed.data.code, parsed.data.confirmed ?? false);
  if (!result.ok && result.reason === "needs_review") return fail(409, "needs_review");
  return NextResponse.json(result);
}
