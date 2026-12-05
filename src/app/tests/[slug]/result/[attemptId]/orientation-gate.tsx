import { ConsentCheckoutButton } from "@/components/consent-checkout-button";
import { PaymentPendingNotice } from "@/components/payment-pending";
import { createUnlockCheckoutSession } from "@/app/actions/checkout";
import { PaidReportNotice } from "@/components/paid-report";

// Shown under the 5 free jobs of a Boussole result. The other jobs are cut
// server-side: nothing below is real data, the grey bars are decoration.
export function OrientationGate({
  testSlug,
  attemptId,
  total,
  pendingUnlock,
}: {
  testSlug: string;
  attemptId: string;
  total: number;
  pendingUnlock: boolean;
}) {
  if (pendingUnlock) {
    return (
      <div className="mt-4 text-center">
        <PaymentPendingNotice />
      </div>
    );
  }

  return (
    <div id="liste-complete" className="mt-2 scroll-mt-20 print:hidden">
      <div aria-hidden="true" className="pointer-events-none select-none space-y-3 py-3 opacity-60 blur-[3px]">
        {[82, 64, 74].map((w) => (
          <div key={w} className="flex items-center gap-4">
            <span className="h-6 w-12 rounded bg-card-border" />
            <span className="h-4 rounded bg-card-border" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-primary/30 bg-card p-6 shadow-sm">
        <p className="text-center text-lg font-semibold tracking-tight">
          {total - 5} autres métiers sont déjà classés pour toi
        </p>
        <ul className="mx-auto mt-3 max-w-sm space-y-1 text-sm text-muted">
          <li>✓ La liste complète des {total} métiers, avec ton pourcentage pour chacun</li>
          <li>✓ Les filtres : jusqu&apos;à bac+2, bac+3 et plus, formation courte</li>
          <li>✓ Ton rapport entier en PDF, à montrer à un conseiller ou à tes proches</li>
        </ul>
        <div className="mt-5">
          <PaidReportNotice slug={testSlug} warnSecondPayment />
          <ConsentCheckoutButton
            action={createUnlockCheckoutSession.bind(null, testSlug, attemptId)}
            label="Débloquer la liste complète et le PDF, 1,99 €"
            className="mt-3 w-full rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
          />
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Un seul paiement, accès à vie, sans abonnement. Pas besoin de compte.
        </p>
      </div>
    </div>
  );
}
