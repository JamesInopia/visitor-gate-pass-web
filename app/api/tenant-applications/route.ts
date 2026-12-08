import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { TenantApplicationSchema } from "@/lib/definitions";
import { fail } from "@/lib/http";
import { isAllowedIdImage } from "@/lib/storage";
import { createApplication, readApplications } from "@/lib/tenant-applications";

const STATUSES = ["pending", "approved", "rejected"] as const;

// Visitors get their own applications; admins get everyone's (optionally ?status=pending).
export async function GET(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "visitor" && profile.role !== "admin") return fail(403);

  const status = new URL(request.url).searchParams.get("status");
  const filter = STATUSES.find((s) => s === status);
  return NextResponse.json(await readApplications(profile, filter));
}

// Visitor applies to become a tenant (multipart form: fullName, email, unitNo, idImage).
export async function POST(request: Request) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "visitor") return fail(403);

  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "Send the application as a form.");

  const parsed = TenantApplicationSchema.safeParse({
    fullName: form.get("fullName"),
    email: form.get("email"),
    unitNo: form.get("unitNo"),
  });
  if (!parsed.success) return fail(400, parsed.error.issues[0].message);

  const idImage = form.get("idImage");
  if (!(idImage instanceof File) || !isAllowedIdImage(idImage))
    return fail(400, "Upload a photo of your ID (JPG, PNG, WebP or HEIC, up to 5 MB).");

  const result = await createApplication(profile, parsed.data, idImage);
  if (result.ok) return NextResponse.json(result.application, { status: 201 });
  return fail(409, result.reason);
}
