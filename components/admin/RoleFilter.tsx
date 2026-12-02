"use client";

export default function RoleFilter({
  value,
  roles,
}: {
  value: string;
  roles: readonly string[];
}) {
  return (
    <select
      name="role"
      defaultValue={value}
      key={value}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={`rounded-full border bg-white px-4 py-1.5 text-sm capitalize ${
        value
          ? "border-blue-800 text-blue-800"
          : "border-gray-300 text-gray-500"
      }`}
    >
      <option value="">All roles</option>
      {roles.map((r) => (
        <option key={r} value={r}>
          {r}
        </option>
      ))}
    </select>
  );
}
