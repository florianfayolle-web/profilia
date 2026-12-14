"use client";

import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/track-event";

// On a phone the payment block is several screens down: keep the way to it in
// reach, and get out of the way as soon as the block itself is visible.
export function StickyUnlockBar({ price, slug }: { price: string; slug: string }) {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const target = document.getElementById("debloquer");
    if (!target) return;
    const update = () => {
      const { top } = target.getBoundingClientRect();
      setHidden(window.scrollY < 200 || top < window.innerHeight);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  if (hidden) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-card-border bg-card/95 p-3 backdrop-blur sm:hidden print:hidden">
      <a
        href="#debloquer"
        onClick={() => trackEvent("sticky_unlock", slug)}
        className="block rounded-full bg-primary px-6 py-3 text-center text-sm font-medium text-primary-foreground"
      >
        Débloquer mon rapport, {price}
      </a>
    </div>
  );
}
