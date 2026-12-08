"use client";

export const FILL_CODE_EVENT = "grant-access:fill-code";

const dispatchFill = (code: string) =>
  window.dispatchEvent(new CustomEvent<string>(FILL_CODE_EVENT, { detail: code }));

// One row of the entry log. A row with a live code can be clicked to put that code in the
// Grant Access box. Dragging to select text for copying does not count as a click.
export default function EntryLogRow({
  code,
  children,
}: {
  code: string | null;
  children: React.ReactNode;
}) {
  if (!code) return <tr className="odd:bg-white even:bg-gray-100">{children}</tr>;

  const use = () => {
    if (window.getSelection()?.toString()) return;
    dispatchFill(code);
  };

  return (
    <tr
      tabIndex={0}
      onClick={use}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          dispatchFill(code);
        }
      }}
      title="Click to use this code in Grant Access"
      className="cursor-pointer odd:bg-white even:bg-gray-100 hover:bg-blue-100! focus-visible:bg-blue-100! focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-800"
    >
      {children}
    </tr>
  );
}
