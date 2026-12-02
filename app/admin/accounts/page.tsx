import Link from "next/link";
import RoleFilter from "@/components/admin/RoleFilter";
import StatusFilter from "@/components/admin/StatusFilter";
import { isAccountStatus, isRole, listAccounts } from "@/lib/accounts";
import { ACCOUNT_STATUSES, ROLES } from "@/db/schema";
import AccountActions from "@/components/admin/AccountActions";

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
  const sp = await searchParams;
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

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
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
    </div>
  );
}
