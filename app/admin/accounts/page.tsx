import Link from "next/link";
import RoleFilter from "@/components/admin/RoleFilter";
import StatusFilter from "@/components/admin/StatusFilter";
import { isAccountStatus, isRole, listAccounts } from "@/lib/accounts";
import { ACCOUNT_STATUSES, ROLES } from "@/db/schema";
import AccountActions from "@/components/admin/AccountActions";
import TenantRequestActions from "@/components/admin/TenantRequestActions";
import { requireAdminPage } from "@/lib/auth";
import { readApplications } from "@/lib/tenant-applications";
import { TIMEZONE } from "@/lib/dates";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";

const COLUMNS = [
  "Name",
  "Role",
  "Email",
  "Contact",
  "Unit No.",
  "Status",
  "Action",
];
const REQUEST_COLUMNS = [
  "Name",
  "Role",
  "Email",
  "Contact",
  "Unit No.",
  "Requested",
  "Action",
];
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TIMEZONE,
  });
const STATUS_BADGE = {
  active: "bg-green-200 text-green-900",
  suspended: "bg-amber-200 text-amber-900",
  banned: "bg-red-200 text-red-900",
} as const;

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const admin = await requireAdminPage();
  const sp = await searchParams;
  const ok = one(sp.ok);
  const err = one(sp.err);
  const q = one(sp.q);
  const roleParam = one(sp.role);
  const role = isRole(roleParam) ? roleParam : undefined;
  const statusParam = one(sp.status);
  const status = isAccountStatus(statusParam) ? statusParam : undefined;
  const requested = Math.max(1, parseInt(one(sp.page), 10) || 1);

  const { rows, page, pages } = await listAccounts({
    q,
    role,
    status,
    page: requested,
  });

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (role) params.set("role", role);
    if (status) params.set("status", status);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/accounts?${qs}` : `/admin/accounts`;
  };

  const filtered = Boolean(q || role || status);

  // Rejected requests are only shown to the visitor who was rejected, not to admins.
  const applications = (await readApplications(admin)).filter(
    (a) => a.status !== "rejected",
  );
  const waiting = applications.filter((a) => a.status === "pending").length;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      {ok && <p className="rounded bg-green-100 p-3 text-green-900">{ok}</p>}
      {err && <p className="rounded bg-red-100 p-3 text-red-900">{err}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">
          Tenant Requests{" "}
          <span className="text-gray-500">
            ({applications.length}
            {waiting > 0 && `, ${waiting} waiting`})
          </span>
        </h2>

        {applications.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center text-gray-500">
            No visitors have asked to become tenants...
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-300 bg-gray-300">
            <table className="w-full border-collapse text-center text-sm">
              <thead>
                <tr className="bg-gray-300">
                  {REQUEST_COLUMNS.map((c) => (
                    <th
                      key={c}
                      className="border-b-2 px-3 py-1.5 text-lg font-semibold"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {applications.map((a) => (
                  <tr key={a.id} className="odd:bg-white even:bg-gray-100">
                    <td className="px-3 py-1.5">{a.fullName}</td>
                    <td className="px-3 py-1.5 capitalize">
                      {a.applicant?.role ?? "visitor"}
                    </td>
                    <td className="px-3 py-1.5">
                      {a.email}
                      {a.status === "pending" &&
                        a.applicant &&
                        !a.applicant.emailMatchesAccount && (
                          <div className="text-xs text-amber-700">
                            Differs from account email (
                            {a.applicant.accountEmail ?? "none"})
                          </div>
                        )}
                    </td>
                    <td className="px-3 py-1.5">
                      {a.applicant?.contact ?? "—"}
                    </td>
                    <td className="px-3 py-1.5">{a.unitNo}</td>
                    <td className="px-3 py-1.5">{when(a.requestedAt)}</td>
                    <td className="px-3 py-1.5">
                      <TenantRequestActions
                        id={a.id}
                        name={a.fullName}
                        unitNo={a.unitNo}
                        decided={a.status !== "pending"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">All Accounts</h2>
      <form method="get" className="flex items-center justify-end gap-4">
        <RoleFilter value={role ?? ""} roles={ROLES} />
        <StatusFilter value={status ?? ""} statuses={ACCOUNT_STATUSES} />
        <div className="relative">
          <svg
            viewBox="0 0 16 16"
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" />
          </svg>
          <input
            name="q"
            defaultValue={q}
            autoComplete="off"
            placeholder="Search name, email, unit..."
            className="w-72 rounded border bg-white py-1 pr-2 pl-9 text-sm"
          />
        </div>
      </form>
      </div>

      <div className="flex-1 overflow-x-auto rounded-lg bg-gray-300 border border-gray-300">
        <table className="w-full border-collapse text-center text-sm">
          <thead>
            <tr className="bg-gray-300">
              {COLUMNS.map((c) => (
                <th
                  key={c}
                  className="border-b-2 px-3 py-1.5 text-lg font-semibold"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr className="bg-white">
                <td colSpan={COLUMNS.length} className="p-8 text-gray-500">
                  No accounts{filtered ? " match your filters" : " yet"}...
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.userId} className="odd:bg-white even:bg-gray-100">
                  <td className="px-3 py-1.5">{r.name}</td>
                  <td className="px-3 py-1.5 capitalize">{r.role}</td>
                  <td className="px-3 py-1.5">{r.email ?? "—"}</td>
                  <td className="px-3 py-1.5">{r.contact ?? "—"}</td>
                  <td className="px-3 py-1.5">{r.unitNo ?? "N/A"}</td>
                  <td className="px-3 py-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-3 py-1.5">
                    {r.role === "admin" ? (
                      <span className="inline-flex size-8 items-center justify-center">
                        —
                      </span>
                    ) : (
                      <AccountActions
                        userId={r.userId}
                        status={r.status}
                        name={r.name}
                      />
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-4 text-sm">
          {page > 1 ? (
            <Link href={href(page - 1)}>← Previous</Link>
          ) : (
            <span className="text-gray-400">← Previous</span>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)}>Next →</Link>
          ) : (
            <span className="text-gray-400">Next →</span>
          )}
        </nav>
      )}
      </section>
    </div>
  );
}
