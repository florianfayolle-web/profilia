"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/track-event";

// Long questionnaires lose people who switch apps or reload: keep the answers
// on this device (nothing sent) for 48 h and pick up where they stopped. Also
// counts who reaches 25 / 50 / 75 %, to see where people give up.
const MAX_AGE_MS = 48 * 3600_000;
const MILESTONES = [25, 50, 75];

export function useQuizSave<A>({
  id,
  testSlug,
  total,
  step,
  answers,
  onRestore,
}: {
  id: string; // empty while the item set is not chosen yet (QI age gate)
  testSlug: string;
  total: number;
  step: number;
  answers: Record<string, A>;
  onRestore: (step: number, answers: Record<string, A>) => void;
}) {
  const [resumed, setResumed] = useState(false);
  const reached = useRef(new Set<number>());
  const key = `profilia_quiz_${id}`;

  useEffect(() => {
    if (!id) return;
    try {
      const s = JSON.parse(localStorage.getItem(key) ?? "null");
      if (s && s.total === total && s.step > 0 && s.step < total && Date.now() - s.at < MAX_AGE_MS) {
        for (const m of MILESTONES) if ((s.step / total) * 100 >= m) reached.current.add(m);
        onRestore(s.step, s.answers);
        setResumed(true);
      }
    } catch {}
    // Once per item set: onRestore is a fresh function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!id || step === 0) return;
    try {
      localStorage.setItem(key, JSON.stringify({ step, total, answers, at: Date.now() }));
    } catch {}
    for (const m of MILESTONES) {
      if ((step / total) * 100 >= m && !reached.current.has(m)) {
        reached.current.add(m);
        trackEvent("quiz_progress", `${testSlug}-${m}`);
      }
    }
  }, [id, key, testSlug, total, step, answers]);

  function clear() {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  const notice = resumed ? (
    <p className="mt-4 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm">
      On reprend là où tu t&apos;étais arrêté.{" "}
      <button
        type="button"
        onClick={() => {
          clear();
          window.location.reload();
        }}
        className="font-semibold text-primary hover:underline"
      >
        Recommencer à zéro
      </button>
    </p>
  ) : null;

  return { clear, notice };
}
