import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { NewRequestSchema, normalizeUnitNo } from "@/lib/definitions";
import { fail } from "@/lib/http";
import { createRequest, readRequests } from "@/lib/requests";
import { isAllowedIdImage } from "@/lib/storage";

// Visitors see requests they sent; tenants see requests sent to them.
export async function GET(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "visitor" && profile.role !== "tenant") return fail(403);
  return NextResponse.json(await readRequests(profile));
}

// Visitor sends a new request (multipart form: hostName, unitNo, visitDate, purpose, contact, idImage).
export async function POST(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "visitor") return fail(403);

  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "Send the request as a form.");

  const parsed = NewRequestSchema.safeParse({
    hostName: form.get("hostName"),
    unitNo: form.get("unitNo"),
    visitDate: form.get("visitDate"),
    purpose: form.get("purpose"),
    contact: form.get("contact"),
  });
  if (!parsed.success) return fail(400, parsed.error.issues[0].message);

  const idImage = form.get("idImage");
  if (!(idImage instanceof File) || !isAllowedIdImage(idImage))
    return fail(400, "Upload a photo of your ID (JPG, PNG, WebP or HEIC, up to 5 MB).");

  const result = await createRequest(
    profile,
    { ...parsed.data, unitNo: normalizeUnitNo(parsed.data.unitNo) },
    idImage,
  );
  if (result.ok) return NextResponse.json(result.request, { status: 201 });
  if (result.reason === "duplicate" || result.reason === "has_active_pass")
    return fail(409, result.reason);
  if (result.reason === "no_tenant") return fail(404, result.reason);
  return fail(400, result.reason);
}
