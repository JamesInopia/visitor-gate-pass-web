"use client";

export default function StatusFilter({
  value,
  statuses,
}: {
  value: string;
  statuses: readonly string[];
}) {
  return (
    <select
      name="status"
      defaultValue={value}
      key={value}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={`rounded-full border bg-white px-4 py-1.5 text-sm capitalize ${
        value
          ? "border-blue-800 text-blue-800"
          : "border-gray-300 text-gray-500"
      }`}
    >
      <option value="">All statuses</option>
      {statuses.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
