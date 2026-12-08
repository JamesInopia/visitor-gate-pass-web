import Link from "next/link";
import { notFound } from "next/navigation";
import TenantRequestActions from "@/components/admin/TenantRequestActions";
import { requireAdminPage } from "@/lib/auth";
import { parseId } from "@/lib/http";
import { readApplication } from "@/lib/tenant-applications";

type Params = Promise<{ id: string }>;

export default async function ReviewApplicationPage({
  params,
}: {
  params: Params;
}) {
  const admin = await requireAdminPage();
  const id = parseId((await params).id);
  const application = id ? await readApplication(admin, id) : null;
  if (!application) notFound();

  const details = [
    ["Name", application.fullName],
    ["Email", application.email],
    ["Room number", application.unitNo],
  ] as const;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <Link
        href="/admin/accounts"
        className="w-fit text-sm font-semibold text-blue-800 hover:underline"
      >
        ← Back to Accounts
      </Link>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Review Tenant Request</h2>

        <div className="grid gap-6 md:grid-cols-2">
          <dl className="flex flex-col gap-4 rounded-lg bg-gray-100 p-4">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-gray-500">{label}</dt>
                <dd className="text-lg break-words">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 rounded-lg bg-gray-100 p-4">
            <p className="text-xs text-gray-500">Submitted ID</p>
            <div className="grid aspect-[4/3] w-full place-items-center overflow-hidden rounded bg-gray-200">
              {application.hasIdImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/tenant-applications/${application.id}/id-image`}
                  alt={`ID submitted by ${application.fullName}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="text-sm text-gray-500">No ID image on file</p>
              )}
            </div>
          </div>
        </div>

        {application.status === "pending" && (
          <div className="flex justify-start">
            <TenantRequestActions
              id={application.id}
              name={application.fullName}
              unitNo={application.unitNo}
              hideReview
            />
          </div>
        )}
      </section>
    </div>
  );
}
