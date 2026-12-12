"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { joinDuo } from "@/app/actions/duo";
import { trackEvent } from "@/lib/track-event";

const STORE = "profilia_duo";
const button =
  "w-full rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90";

// Phone share sheet when there is one, clipboard otherwise.
export function DuoShare({ path, label, text }: { path: string; label: string; text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  async function share() {
    const url = `${window.location.origin}${path}`;
    trackEvent("duo_share");
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch (err) {
      if ((err as Error).name !== "AbortError") setState("manual");
    }
  }
  return (
    <>
      <button type="button" onClick={share} className={button}>
        {state === "copied" ? "Lien copié : envoie-le" : label}
      </button>
      {state === "manual" && (
        <p className="mt-2 break-all text-left text-xs text-muted">
          Copie ce lien : {typeof window !== "undefined" && `${window.location.origin}${path}`}
        </p>
      )}
    </>
  );
}

// Invitation page: remember who invited, then take the normal test.
export function DuoStart({ token }: { token: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={button}
      onClick={() => {
        try {
          localStorage.setItem(STORE, token);
        } catch {}
        trackEvent("duo_start");
        router.push("/tests/pcm/run");
      }}
    >
      Faire le test (gratuit, environ 9 minutes)
    </button>
  );
}

const subscribe = () => () => {};
const readInvite = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

// Result page of someone who came through an invitation.
export function DuoJoin({ attemptId }: { attemptId: string }) {
  const token = useSyncExternalStore(subscribe, readInvite, () => null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (token) joinDuo(token, attemptId).then(setUrl).catch(() => {});
  }, [token, attemptId]);
  if (!url) return null;
  return (
    <a
      href={url}
      onClick={() => {
        try {
          localStorage.removeItem(STORE);
        } catch {}
        trackEvent("duo_join");
      }}
      className={`mb-6 block text-center ${button} print:hidden`}
    >
      Voir notre comparaison à deux →
    </a>
  );
}
