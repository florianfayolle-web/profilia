"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/track-event";

// Shown when someone comes back from the payment page without paying.
export function CheckoutCancelled({ slug }: { slug: string }) {
  useEffect(() => trackEvent("checkout_cancelled", slug), [slug]);

  return (
    <div role="status" className="mb-6 rounded-xl border border-primary/30 bg-card p-4 text-sm print:hidden">
      <p className="font-medium">Paiement non finalisé, rien n&apos;a été débité.</p>
      <p className="mt-1 text-muted">
        Ton résultat est toujours là.{" "}
        <a href="#debloquer" className="font-medium text-primary hover:underline">
          Reprendre où tu en étais
        </a>
      </p>
    </div>
  );
}
