import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { fail } from "@/lib/http";
import { readHistory } from "@/lib/history";

// Expired gatepasses for the signed-in visitor or tenant, newest first.
export async function GET(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "visitor" && profile.role !== "tenant") return fail(403);
  return NextResponse.json(await readHistory(profile));
}
