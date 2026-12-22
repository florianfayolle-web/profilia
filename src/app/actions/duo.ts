"use server";

import { isWithdrawnTest } from "@/lib/withdrawn";
import { redirect } from "next/navigation";
import { duoKey, duoToken, getPcmAttempt, readDuoToken } from "@/lib/duo";
import { DUO_PRICE_CENTS } from "@/lib/pricing";
import { stripe } from "@/lib/stripe";

// The invited person finished the test: give them the address of the pair.
export async function joinDuo(inviteToken: string, attemptId: string) {
  if (isWithdrawnTest("pcm")) return null;
  const inviterId = readDuoToken(inviteToken);
  if (!inviterId || inviterId === attemptId) return null;
  const [a, b] = await Promise.all([getPcmAttempt(inviterId), getPcmAttempt(attemptId)]);
  if (!a || !b) return null;
  return `/duo/${inviteToken}/${duoToken(b.id)}`;
}

export async function createDuoCheckoutSession(tokenA: string, tokenB: string) {
  if (isWithdrawnTest("pcm")) redirect("/tests");
  const [idA, idB] = [readDuoToken(tokenA), readDuoToken(tokenB)];
  const [a, b] = idA && idB && idA !== idB ? await Promise.all([getPcmAttempt(idA), getPcmAttempt(idB)]) : [null, null];
  const path = `/duo/${tokenA}/${tokenB}`;
  if (!a || !b) redirect("/tests");
  if (a.result._duo?.[duoKey(b.id)]) redirect(path);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    // The Stripe account is shared by several sites: show this one's name.
    branding_settings: { display_name: "Profilia" },
    custom_text: {
      submit: { message: "Paiement sécurisé pour Profilia. Votre rapport à deux s'affiche tout de suite après le paiement." },
    },
    line_items: [
      {
        price_data: {
          currency: "eur",
          unit_amount: DUO_PRICE_CENTS,
          product_data: { name: "Six façons : le rapport à deux" },
        },
        quantity: 1,
      },
    ],
    // No attempt_id here: the webhook must not unlock either single report.
    metadata: { duo_a: a.id, duo_b: b.id },
    success_url: `${siteUrl}${path}?checkout=success`,
    cancel_url: `${siteUrl}${path}`,
  });
  if (!session.url) throw new Error("Impossible de créer la session de paiement Stripe.");
  redirect(session.url);
}
