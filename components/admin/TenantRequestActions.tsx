"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { approveTenantRequest, rejectTenantRequest } from "@/app/admin/accounts/actions";

const MENU_W = 176;
const MENU_H_ESTIMATE = 140;

export default function TenantRequestActions({
  id,
  name,
  unitNo,
  decided = false,
  hideReview = false,
}: {
  id: string;
  name: string;
  unitNo: string;
  // Already approved or rejected: only Review is offered.
  decided?: boolean;
  hideReview?: boolean;
}) {
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Kebab menu (table rows). On the review page (hideReview) the buttons are shown inline instead.
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;
  const close = () => setPos(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (mode && d && !d.open) d.showModal();
  }, [mode]);

  const toggle = () => {
    if (open) return close();
    const r = btnRef.current!.getBoundingClientRect();
    const left = Math.max(8, r.right - MENU_W);
    setPos(
      r.bottom + MENU_H_ESTIMATE > window.innerHeight
        ? { bottom: window.innerHeight - r.top + 4, left }
        : { top: r.bottom + 4, left },
    );
  };

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const approving = mode === "approve";

  return (
    <>
      {hideReview ? (
        !decided && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("approve")}
              className="rounded bg-green-600 px-4 py-1.5 text-sm font-semibold text-white hover:cursor-pointer hover:brightness-110"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => setMode("reject")}
              className="rounded bg-red-500 px-4 py-1.5 text-sm font-semibold text-white hover:cursor-pointer hover:brightness-110"
            >
              Reject
            </button>
          </div>
        )
      ) : (
        <>
          <button
            ref={btnRef}
            type="button"
            onClick={toggle}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Actions for ${name}`}
            className="inline-flex size-8 items-center justify-center rounded-full hover:cursor-pointer hover:bg-gray-200"
          >
            <svg viewBox="0 0 16 16" aria-hidden className="size-5" fill="currentColor">
              <circle cx="8" cy="3" r="1.5" />
              <circle cx="8" cy="8" r="1.5" />
              <circle cx="8" cy="13" r="1.5" />
            </svg>
          </button>
          {open &&
            createPortal(
              <div
                ref={menuRef}
                role="menu"
                style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: MENU_W }}
                className="fixed z-50 rounded-lg border border-gray-200 bg-white py-1 text-left shadow-md"
              >
                {!decided && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMode("approve");
                        close();
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:cursor-pointer hover:bg-gray-100"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMode("reject");
                        close();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:cursor-pointer hover:bg-gray-100"
                    >
                      Reject
                    </button>
                  </>
                )}
                <Link
                  href={`/admin/accounts/applications/${id}`}
                  role="menuitem"
                  onClick={close}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
                >
                  Review
                </Link>
              </div>,
              document.body,
            )}
        </>
      )}

      {mode && (
        <dialog
          ref={dialogRef}
          onClose={() => setMode(null)}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          className="m-auto w-full max-w-sm rounded-lg p-6 text-left shadow-xl backdrop:bg-black/40"
        >
          <h2 className="text-lg font-semibold">
            {approving ? "Approve" : "Reject"} {name}?
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {approving
              ? `They will become a tenant of Unit ${unitNo}. Their earlier visitor requests and ID photos will be cleared.`
              : "They will stay a visitor and can apply again."}
          </p>
          <form
            action={approving ? approveTenantRequest : rejectTenantRequest}
            onSubmit={() => dialogRef.current?.close()}
            className="mt-4"
          >
            <input type="hidden" name="id" value={id} />
            {!approving && (
              <input
                name="note"
                maxLength={300}
                placeholder="Reason (optional)"
                className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              />
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded border border-gray-300 px-4 py-1.5 text-sm hover:cursor-pointer hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                className={`rounded px-4 py-1.5 text-sm text-white hover:cursor-pointer hover:brightness-110 ${
                  approving ? "bg-blue-800" : "bg-red-600"
                }`}
              >
                {approving ? "Approve" : "Reject"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
