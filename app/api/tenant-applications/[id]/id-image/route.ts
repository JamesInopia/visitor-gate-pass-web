import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { fail, parseId } from "@/lib/http";
import { downloadIdImage } from "@/lib/storage";
import { readApplicationIdImagePath } from "@/lib/tenant-applications";

type Ctx = { params: Promise<{ id: string }> };

// The ID photo a visitor submitted with their tenant application. Admin only.
export async function GET(request: Request, { params }: Ctx) {
  const profile = await getProfile(request);
  if (!profile) return fail(401);
  if (profile.role !== "admin") return fail(403);

  const id = parseId((await params).id);
  if (!id) return fail(404);

  const path = await readApplicationIdImagePath(id);
  const image = path && (await downloadIdImage(path));
  if (!image) return fail(404);
  return new NextResponse(image.body, {
    headers: { "Content-Type": image.type, "Cache-Control": "private, no-store" },
  });
}
