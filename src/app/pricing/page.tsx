import type { Metadata } from "next";
import Link from "next/link";
import { createSubscriptionCheckoutSession } from "@/app/actions/checkout";
import { ConsentCheckoutButton } from "@/components/consent-checkout-button";

export const metadata: Metadata = {
  title: "Tarifs : 1,99 € par test ou 9,99 €/mois",
  description:
    "1,99€ pour débloquer un test à l'unité, ou 9,99€/mois pour débloquer tous les tests en illimité. Annulable à tout moment.",
  alternates: { canonical: "/pricing" },
};

const FAQ = [
  {
    question: "Faut-il un compte pour acheter un rapport ?",
    answer:
      "Non. Tu peux passer un test et payer son rapport sans compte. Avec un compte, tes résultats sont conservés et tu les retrouves à tout moment.",
  },
  {
    question: "Les questions sont-elles payantes ?",
    answer: "Non. Tu réponds à toutes les questions gratuitement, seul le rapport complet se paie, à la fin.",
  },
  {
    question: "Le paiement à l'unité est-il un abonnement ?",
    answer: "Non. Tu paies une seule fois et l'accès au rapport reste ouvert à vie.",
  },
  {
    question: "Comment arrêter l'abonnement ?",
    answer: "Depuis la page Mon compte, avec le bouton Gérer, à tout moment.",
  },
];

export default function PricingPage() {
  return (
    <div className="sky-gradient">
      <div className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Nos tarifs</h1>
        <p className="mt-4 text-muted">
          Débloque le test de ton choix à l&apos;unité, ou{" "}
          <strong className="text-foreground">tous les tests</strong> en
          illimité avec l&apos;abonnement.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col rounded-xl border border-card-border bg-card p-8 shadow-sm">
            <p className="text-sm font-medium text-muted">À l&apos;unité</p>
            <p className="mt-2 text-4xl font-semibold">
              1,99&nbsp;€
              <span className="text-base font-normal text-muted">
                {" "}
                / test
              </span>
            </p>
            <ul className="mt-6 flex-1 space-y-2 text-left text-sm text-muted">
              <li>Le test de ton choix, débloqué à vie</li>
              <li>Rapport détaillé, téléchargeable en PDF, sauvegardé dans ton compte</li>
              <li>Aucun engagement</li>
            </ul>
            <Link
              href="/tests"
              className="mt-8 w-full rounded-full border border-card-border px-6 py-3 text-sm font-medium transition hover:border-primary/40"
            >
              Choisir un test
            </Link>
          </div>

          <div className="relative flex flex-col rounded-xl border border-primary/40 bg-card p-8 shadow-sm">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              Le plus avantageux
            </span>
            <p className="text-sm font-medium text-muted">
              Abonnement illimité
            </p>
            <p className="mt-2 text-4xl font-semibold">
              9,99&nbsp;€
              <span className="text-base font-normal text-muted">
                {" "}
                / mois
              </span>
            </p>
            <ul className="mt-6 flex-1 space-y-2 text-left text-sm text-muted">
              <li>Tous les tests débloqués, sans limite de nombre</li>
              <li>
                Nouveaux tests ajoutés régulièrement, inclus automatiquement
              </li>
              <li>Annulable à tout moment</li>
            </ul>
            <div className="mt-8">
              <ConsentCheckoutButton
                action={createSubscriptionCheckoutSession}
                label="S'abonner"
                className="w-full rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
              />
            </div>
          </div>
        </div>

        <section className="mt-16 text-left">
          <h2 className="text-xl font-semibold tracking-tight">Questions sur les tarifs</h2>
          <div className="mt-5 space-y-5">
            {FAQ.map((item) => (
              <div key={item.question}>
                <h3 className="font-medium">{item.question}</h3>
                <p className="mt-1 text-sm text-muted">{item.answer}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">
            Pas encore choisi ?{" "}
            <Link href="/tests" className="font-medium text-primary hover:underline">
              Voir tous les tests
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
