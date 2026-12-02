"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { setAccountStatus } from "@/app/admin/accounts/actions";
import type { AccountStatus } from "@/db/schema";

type Item = {
  label: string;
  status: AccountStatus;
  danger?: boolean;
  confirm: string;
};

const ITEMS: Record<AccountStatus, Item[]> = {
  active: [
    {
      label: "Suspend",
      status: "suspended",
      confirm:
        "They will be automatically signed out and their active gate pass revoked.",
    },
    {
      label: "Ban",
      status: "banned",
      danger: true,
      confirm:
        "They will be automatically signed out and their active gate pass revoked.",
    },
  ],
  suspended: [
    {
      label: "Reinstate",
      status: "active",
      confirm: "They will be able to sign in and use the app again.",
    },
    {
      label: "Ban",
      status: "banned",
      danger: true,
      confirm:
        "They will be automatically signed out and their active gate pass revoked.",
    },
  ],
  banned: [
    {
      label: "Unban",
      status: "active",
      confirm: "They will be able to sign in and use the app again.",
    },
  ],
};

const MENU_W = 176;
const MENU_H_ESTIMATE = 96;

export default function AccountActions({
  userId,
  status,
  name,
}: {
  userId: number;
  status: AccountStatus;
  name: string;
}) {
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;
  const close = () => setPos(null);

  const [pending, setPending] = useState<Item | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (pending && d && !d.open) d.showModal();
  }, [pending]);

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
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t))
        close();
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

  return (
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
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          className="size-5"
          fill="currentColor"
        >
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
            style={{
              top: pos.top,
              bottom: pos.bottom,
              left: pos.left,
              width: MENU_W,
            }}
            className="fixed z-50 rounded-lg border border-gray-200 bg-white py-1 text-left shadow-md"
          >
            {ITEMS[status].map((item) => (
              <button
                key={item.status}
                type="button"
                role="menuitem"
                onClick={() => {
                  setPending(item);
                  close();
                }}
                className={`w-full px-4 py-2 text-left text-sm hover:cursor-pointer hover:bg-gray-100 ${
                  item.danger ? "text-red-600" : ""
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
      {pending && (
        <dialog
          ref={dialogRef}
          onClose={() => setPending(null)}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          className="m-auto w-full max-w-sm rounded-lg p-6 text-left shadow-xl backdrop:bg-black/40"
        >
          <h2 className="text-lg font-semibold">
            {pending.label} {name}?
          </h2>
          <p className="mt-2 text-sm text-gray-600">{pending.confirm}</p>
          <form
            action={setAccountStatus}
            onSubmit={() => dialogRef.current?.close()}
            className="mt-6 flex justify-end gap-3"
          >
            <input type="hidden" name="id" value={userId} />
            <input type="hidden" name="status" value={pending.status} />
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded border border-gray-300 px-4 py-1.5 text-sm hover:cursor-pointer hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              className={`rounded px-4 py-1.5 text-sm text-white hover:cursor-pointer hover:brightness-110 ${
                pending.danger ? "bg-red-600" : "bg-blue-800"
              }`}
            >
              {pending.label}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
