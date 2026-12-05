"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// A buyer without an account only has the URL of their report. Keep it on
// this device (no cookie, nothing sent anywhere) so they can find it again,
// and warn them before they pay a second time for the same test.
const KEY = "profilia_paid_reports";
const PENDING_KEY = "profilia_pending_report";
const PATH_RE = /^\/tests\/([^/]+)\/result\/[0-9a-f-]{36}$/;

export type PaidReport = { path: string; title: string; at: number };

export function readPaidReports(): PaidReport[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]") as PaidReport[];
    return Array.isArray(list) ? list.filter((r) => PATH_RE.test(r?.path)) : [];
  } catch {
    return [];
  }
}

export function SavePaidReport({ path, title }: { path: string; title: string }) {
  useEffect(() => {
    try {
      const others = readPaidReports().filter((r) => r.path !== path);
      localStorage.setItem(KEY, JSON.stringify([{ path, title, at: Date.now() }, ...others].slice(0, 20)));
      const pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");
      if (pending && PATH_RE.exec(pending.path)?.[1] === PATH_RE.exec(path)?.[1]) {
        localStorage.removeItem(PENDING_KEY);
      }
    } catch {}
  }, [path, title]);
  return null;
}

export function PaidReportNotice({
  slug,
  warnSecondPayment = false,
  className = "",
}: {
  slug: string;
  warnSecondPayment?: boolean;
  className?: string;
}) {
  const [item, setItem] = useState<PaidReport | null>(null);
  useEffect(() => {
    setItem(
      readPaidReports().find(
        (r) => PATH_RE.exec(r.path)?.[1] === slug && r.path !== window.location.pathname
      ) ?? null
    );
  }, [slug]);
  if (!item) return null;
  return (
    <div className={`rounded-xl border-2 border-primary/40 bg-primary/5 p-4 text-left text-sm print:hidden ${className}`}>
      <p className="font-semibold">Tu as déjà débloqué un rapport pour ce test sur cet appareil.</p>
      <p className="mt-1 text-muted">
        {warnSecondPayment
          ? "Payer ici serait un second paiement, pour ce nouveau résultat."
          : "Refaire le test crée un nouveau résultat, à débloquer à part."}
      </p>
      <Link href={item.path} className="mt-2 inline-block font-semibold text-primary hover:underline">
        Retrouver mon rapport →
      </Link>
    </div>
  );
}
