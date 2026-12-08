import AutoRefresh from "@/components/admin/AutoRefresh";
import EntryLogRow from "@/components/admin/EntryLogRow";
import GrantAccessPanel from "@/components/admin/GrantAccessPanel";
import { TIMEZONE } from "@/lib/dates";
import { readTodayEntryLog } from "@/lib/scan";

export const dynamic = "force-dynamic";

const COLUMNS = ["Visitor", "Contact", "Unit", "Time", "Date", "Code", "Action"];

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const KIND_BADGE = {
  enter: "bg-green-200 text-green-900",
  exit: "bg-red-200 text-red-900",
} as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export default async function GrantAccessPage() {
  const events = await readTodayEntryLog();

  return (
    <div className="grid min-w-0 flex-1 gap-4 lg:grid-cols-5">
      <div className="flex flex-col lg:col-span-2">
        <GrantAccessPanel timeZone={TIMEZONE} />
      </div>

      <section className="flex min-w-0 flex-col rounded-lg border border-gray-300 bg-white p-4 lg:col-span-3">
        <div className="mb-3 text-center">
          <h2 className="text-2xl font-semibold">Entry Log</h2>
          <p className="text-sm text-gray-500">Today, {dateFmt.format(new Date())}</p>
          <p className="text-xs text-gray-500">
            Click a row to put its code in Grant Access.
          </p>
        </div>

        <div className="flex-1 overflow-x-auto rounded-lg border border-gray-300 bg-gray-300">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="bg-gray-300">
                {COLUMNS.map((c) => (
                  <th key={c} className="border-b-2 px-3 py-1.5 text-base font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr className="bg-white">
                  <td colSpan={COLUMNS.length} className="p-8 text-gray-500">
                    No entries or exits recorded today...
                  </td>
                </tr>
              ) : (
                events.map((e) => {
                  const at = new Date(e.at);
                  return (
                    <EntryLogRow key={e.id} code={e.code}>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-2 text-left">
                          <span
                            aria-hidden
                            className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-800 text-xs font-semibold text-white"
                          >
                            {initials(e.visitorName)}
                          </span>
                          {e.visitorName}
                        </div>
                      </td>
                      <td className="px-3 py-1.5">{e.contact ?? "—"}</td>
                      <td className="px-3 py-1.5">{e.unitNo ?? "N/A"}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{timeFmt.format(at).toUpperCase()}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{dateFmt.format(at)}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {e.code ? (
                          <span className="font-semibold underline">
                            {e.code.replace("-", " - ")}
                          </span>
                        ) : (
                          <span className="text-gray-500">Expired</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${KIND_BADGE[e.kind]}`}
                        >
                          {e.kind}
                        </span>
                      </td>
                    </EntryLogRow>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AutoRefresh />
    </div>
  );
}
