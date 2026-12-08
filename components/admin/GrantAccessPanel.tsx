"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { checkCode, recordEntry } from "@/app/admin/grant-access/actions";
import { FILL_CODE_EVENT } from "@/components/admin/EntryLogRow";
import type { ScanOutcome, ScanPreview } from "@/lib/scan";

type Preview = Extract<ScanPreview, { ok: true }>;
type Result = Exclude<ScanOutcome, { reason: "needs_review" }>;

type Phase =
  | { kind: "idle"; notice?: string }
  | { kind: "review"; code: string; preview: Preview }
  | { kind: "result"; result: Result }
  | { kind: "failed"; message: string };

const DENIED: Record<string, { title: string; why: (r: Record<string, string | undefined>, f: (iso: string) => string) => string }> = {
  invalid: { title: "Invalid code", why: () => "This code does not match any gatepass." },
  expired: { title: "Gatepass expired", why: (r, f) => (r.expiresAt ? `Expired ${f(r.expiresAt)}` : "Expired") },
  not_yet: {
    title: "Not valid yet",
    why: (r, f) => (r.startsAt ? `Valid from ${f(r.startsAt)}` : "It is not the visitor's scheduled time yet."),
  },
  revoked: { title: "Gatepass revoked", why: () => "This gatepass was cancelled by the building." },
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}

function Details({
  info,
}: {
  info: { visitorName?: string; hostName?: string; unitNo?: string | null; purpose?: string | null };
}) {
  return (
    <div className="space-y-3 rounded-lg bg-gray-100 p-4 text-left">
      {info.visitorName && (
        <Field label="Visitor">
          <span className="text-lg font-semibold">{info.visitorName}</span>
        </Field>
      )}
      {info.hostName && (
        <Field label="Visiting">
          {info.hostName}
          {info.unitNo ? ` · Unit ${info.unitNo}` : ""}
        </Field>
      )}
      {info.purpose && <Field label="Purpose of visit">{info.purpose}</Field>}
    </div>
  );
}

export default function GrantAccessPanel({ timeZone }: { timeZone: string }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone });

  useEffect(() => {
    if (phase.kind === "idle") inputRef.current?.focus();
  }, [phase.kind]);

  // A row in the entry log was clicked: put its code in the box, ready to check.
  const busy = useRef(false);
  busy.current = pending;
  useEffect(() => {
    const onFill = (e: Event) => {
      if (busy.current) return;
      setCode((e as CustomEvent<string>).detail);
      setPhase({ kind: "idle" });
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    };
    window.addEventListener(FILL_CODE_EVENT, onFill);
    return () => window.removeEventListener(FILL_CODE_EVENT, onFill);
  }, []);

  const reset = (notice?: string) => {
    setCode("");
    setPhase({ kind: "idle", notice });
  };

  const fail = () =>
    setPhase({ kind: "failed", message: "Could not reach the server. Nothing was recorded." });

  const record = (c: string, confirmed: boolean) =>
    startTransition(async () => {
      try {
        const result = await recordEntry(c, confirmed);
        if (!result.ok && result.reason === "needs_review") {
          setPhase({ kind: "failed", message: "This is a first entry and needs an ID check. Nothing was recorded." });
        } else {
          setPhase({ kind: "result", result: result as Result });
        }
      } catch {
        fail();
      }
    });

  const check = (raw: string) => {
    const c = raw.trim();
    if (!c || pending) return;
    startTransition(async () => {
      try {
        const preview = await checkCode(c);
        if (!preview.ok) setPhase({ kind: "result", result: preview });
        // Exit or re-entry: no ID check, record straight away.
        else if (!preview.firstEntry) {
          const result = await recordEntry(c, false);
          if (!result.ok && result.reason === "needs_review") fail();
          else setPhase({ kind: "result", result: result as Result });
        } else setPhase({ kind: "review", code: c, preview });
      } catch {
        fail();
      }
    });
  };

  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-gray-300 bg-white p-6 text-center">
      <h1 className="text-2xl font-semibold">Grant Access</h1>

      {phase.kind === "idle" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            check(code);
          }}
          className="mx-auto mt-8 flex w-full max-w-sm flex-col gap-3 text-left"
        >
          <label htmlFor="gate-code" className="text-sm text-gray-600">
            Enter the visitor&apos;s gatepass code
          </label>
          <input
            id="gate-code"
            ref={inputRef}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={12}
            placeholder="XXXX-XXXX"
            className="rounded border border-gray-300 bg-white px-4 py-3 text-center text-xl tracking-widest"
          />
          <button
            disabled={code.trim() === "" || pending}
            className="rounded bg-blue-800 px-4 py-2.5 text-lg font-semibold text-white hover:cursor-pointer hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Checking…" : "Check"}
          </button>
          {phase.notice && <p className="text-center text-sm text-gray-500">{phase.notice}</p>}
        </form>
      )}

      {phase.kind === "review" && (
        <div className="mx-auto mt-6 flex w-full max-w-md flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold">Verify Visitor ID</h2>
            <p className="text-sm text-gray-600">
              First entry. Check that the ID matches the person at the gate.
            </p>
          </div>
          <div className="space-y-2 rounded-lg bg-gray-100 p-4 text-left">
            <p className="text-xs text-gray-500">Submitted ID</p>
            <IdImage url={phase.preview.idImageUrl} />
          </div>
          <Details info={phase.preview} />
          <div className="flex flex-col gap-2">
            <button
              disabled={pending}
              onClick={() => record(phase.code, true)}
              className="rounded bg-blue-800 px-4 py-2.5 text-lg font-semibold text-white hover:cursor-pointer hover:brightness-110 disabled:opacity-50"
            >
              {pending ? "Recording…" : "Let them in"}
            </button>
            <button
              disabled={pending}
              onClick={() => reset("Entry not allowed. Nothing was recorded.")}
              className="rounded bg-red-600 px-4 py-2.5 text-lg font-semibold text-white hover:cursor-pointer hover:brightness-110 disabled:opacity-50"
            >
              Do not allow
            </button>
          </div>
        </div>
      )}

      {phase.kind === "result" && <ResultView result={phase.result} when={when} onNext={() => reset()} />}

      {phase.kind === "failed" && (
        <div className="mx-auto mt-8 flex w-full max-w-sm flex-col gap-4">
          <p>{phase.message}</p>
          <button
            onClick={() => reset()}
            className="rounded bg-blue-800 px-4 py-2.5 text-lg font-semibold text-white hover:cursor-pointer hover:brightness-110"
          >
            Try again
          </button>
        </div>
      )}
    </section>
  );
}

function IdImage({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="grid aspect-[4/3] w-full place-items-center overflow-hidden rounded bg-gray-200">
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Visitor's submitted ID"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <p className="text-sm text-gray-500">
          {failed ? "Could not load the ID image" : "No ID image on file"}
        </p>
      )}
    </div>
  );
}

function ResultView({
  result,
  when,
  onNext,
}: {
  result: Result;
  when: (iso: string) => string;
  onNext: () => void;
}) {
  const ok = result.ok;
  const denied = !result.ok ? DENIED[result.reason] ?? DENIED.invalid : null;
  const info = result as {
    visitorName?: string;
    hostName?: string;
    unitNo?: string | null;
    purpose?: string | null;
    expiresAt?: string;
    startsAt?: string;
    at?: string;
  };

  const entering = ok && result.action === "enter";

  return (
    <div className="mx-auto mt-6 flex w-full max-w-md flex-col gap-4">
      {ok ? (
        <div
          className={`rounded-lg p-5 text-white ${entering ? "bg-green-600" : "bg-red-600"}`}
        >
          <p className="text-2xl font-semibold">
            {entering ? "Entry Recorded" : "Exit Recorded"}
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-red-600 p-5 text-white">
          <p className="text-2xl font-semibold">Access denied</p>
          <p>{denied!.title}</p>
          <p className="mt-1 text-sm opacity-90">
            {denied!.why(info as Record<string, string | undefined>, when)}
          </p>
        </div>
      )}
      {info.visitorName && <Details info={info} />}
      <button
        onClick={onNext}
        className="rounded bg-blue-800 px-4 py-2.5 text-lg font-semibold text-white hover:cursor-pointer hover:brightness-110"
      >
        Next visitor
      </button>
    </div>
  );
}
