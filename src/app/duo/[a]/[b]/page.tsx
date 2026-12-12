import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createDuoCheckoutSession } from "@/app/actions/duo";
import { ConsentCheckoutButton } from "@/components/consent-checkout-button";
import { DuoShare } from "@/components/duo";
import { PaymentPendingNotice } from "@/components/payment-pending";
import { duoKey, getPcmAttempt, readDuoToken, type DuoSide } from "@/lib/duo";
import { pairContent, TALK } from "@/lib/duo-content";
import { DUO_PRICE_CENTS } from "@/lib/pricing";
import { formatPrice } from "@/lib/types";

export const metadata: Metadata = {
  title: "Votre rapport à deux",
  robots: { index: false, follow: false },
};

const card = "rounded-2xl border border-card-border bg-card p-6";

export default async function DuoPage(props: PageProps<"/duo/[a]/[b]">) {
  const { a: tokenA, b: tokenB } = await props.params;
  const { checkout } = await props.searchParams;
  const [idA, idB] = [readDuoToken(tokenA), readDuoToken(tokenB)];
  if (!idA || !idB || idA === idB) notFound();
  const [a, b] = await Promise.all([getPcmAttempt(idA), getPcmAttempt(idB)]);
  if (!a || !b) notFound();

  const paid = !!a.result._duo?.[duoKey(b.id)];
  const pair = pairContent(a.result.baseKey, b.result.baseKey);
  const sides: [string, DuoSide][] = [
    ["La personne qui invite", a.result],
    ["La personne invitée", b.result],
  ];
  const price = formatPrice(DUO_PRICE_CENTS, "eur");

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-center text-2xl font-bold">
        {a.result.baseType.name} et {b.result.baseType.name}
      </h1>
      <p className="mt-2 text-center text-sm text-muted">Chacun lit sa carte.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {sides.map(([who, r]) => (
          <div key={who} className={card}>
            <p className="text-xs uppercase tracking-wide text-muted">{who}</p>
            <p className="mt-2 text-xl font-bold">{r.baseType.name}</p>
            <p className="mt-1 text-sm italic text-muted">{r.baseType.citation}</p>
            <p className="mt-3 text-sm text-foreground/80">{r.baseType.perception}</p>
          </div>
        ))}
      </div>

      <div className={`mt-6 ${card}`}>
        <h2 className="font-semibold">Ce qui vous rapproche</h2>
        <p className="mt-2 text-sm text-foreground/80">{pair.bond}</p>
      </div>

      {paid ? (
        <>
          <div className={`mt-6 ${card}`}>
            <h2 className="font-semibold">Ce qui vous fait vous braquer</h2>
            <p className="mt-2 text-sm text-foreground/80">{pair.clash}</p>
            <h2 className="mt-5 font-semibold">Votre règle à deux</h2>
            <p className="mt-2 text-sm text-foreground/80">{pair.rule}</p>
          </div>
          {sides.map(([who, r]) => (
            <div key={who} className={`mt-6 ${card}`}>
              <p className="text-xs uppercase tracking-wide text-muted">
                {who} · {r.baseType.name}
              </p>
              <h2 className="mt-2 font-semibold">Comment lui parler</h2>
              <p className="mt-2 text-sm text-foreground/80">Ce qui passe : {TALK[r.baseKey].say}</p>
              <p className="mt-1 text-sm text-foreground/80">À éviter : {TALK[r.baseKey].avoid}</p>
              <h2 className="mt-5 font-semibold">En ce moment (phase {r.phaseType.name})</h2>
              <p className="mt-2 text-sm text-foreground/80">{r.phaseInfo.besoin}</p>
              <p className="mt-2 text-sm text-foreground/80">{r.phaseInfo.signal}</p>
              <p className="mt-2 text-sm text-foreground/80">{r.phaseInfo.demande}</p>
            </div>
          ))}
          <p className="mt-6 text-center text-xs text-muted">
            Gardez l&apos;adresse de cette page : elle reste ouverte pour vous deux.
          </p>
        </>
      ) : checkout === "success" ? (
        <div className="mt-6 text-center">
          <PaymentPendingNotice />
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-primary/30 bg-card p-6">
          <h2 className="font-semibold">Le rapport à deux vous dit ensuite</h2>
          <ul className="mt-3 space-y-2 text-sm text-foreground/80">
            <li>🔒 Ce qui vous fait vous braquer</li>
            <li>🔒 Une règle simple pour vous deux</li>
            <li>🔒 La phrase qui passe avec chacun, et ce qu&apos;il vaut mieux éviter</li>
            <li>🔒 Ce dont chacun a besoin en ce moment et ses signes de stress</li>
          </ul>
          <div className="mt-4">
            <ConsentCheckoutButton
              action={createDuoCheckoutSession.bind(null, tokenA, tokenB)}
              label={`Débloquer notre rapport à deux, ${price}`}
              track="duo"
              className="w-full rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
              note="Un seul paiement pour vous deux, sans compte."
            />
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 text-center text-sm text-muted">Envoie cette page à l&apos;autre personne : vous verrez la même chose.</p>
        <DuoShare path={`/duo/${tokenA}/${tokenB}`} label="Envoyer la comparaison" text="Voici notre comparaison :" />
      </div>
    </div>
  );
}
