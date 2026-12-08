"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-fetches the server data on an interval so scans made elsewhere (e.g. the guard's phone) show up.
export default function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
