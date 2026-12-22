import { WITHDRAWN_SLUGS_FILTER } from "@/lib/withdrawn";
import Link from "next/link";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/test-category";
import { CategoryIcon } from "@/components/category-icon";
import { createPublicClient } from "@/lib/supabase/public";
import { GUIDES } from "@/lib/guides";
import type { Test } from "@/lib/types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Tous les tests",
  description:
    "QI, DISC, Big Five, orientation, TDAH, HPI : tous les tests de personnalité et de raisonnement. Questions gratuites, seul le rapport complet est payant.",
  alternates: { canonical: "/tests" },
};

export default async function TestsPage() {
  const { data: tests } = await createPublicClient()
    .from("tests")
    .select("slug, title")
    .eq("is_active", true)
    .not("slug", "in", WITHDRAWN_SLUGS_FILTER)
    .order("title")
    .returns<Pick<Test, "slug" | "title">[]>();

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Tous les tests</h1>
      <p className="mt-2 text-muted">
        Réponds à toutes les questions de chaque test gratuitement, sans
        engagement : seul ton rapport complet est payant, à la fin. Choisis une catégorie selon ton objectif :
      </p>

      <Link
        href="/trois-cercles"
        className="mt-8 flex items-center gap-4 rounded-2xl border border-card-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
      >
        <svg viewBox="0 0 160 160" className="h-14 w-14 shrink-0" aria-hidden="true">
          <circle cx="80" cy="80" r="76" fill="#FFB84A" />
          <circle cx="80" cy="80" r="52" fill="#E0267F" />
          <circle cx="80" cy="80" r="28" fill="#5B21B6" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Agir, influencer, accepter : où te situes-tu ?</p>
          <p className="text-sm text-muted">Test gratuit en 10 scènes, résultat immédiat, sans compte.</p>
        </div>
        <span className="text-sm font-semibold text-primary">Faire le test →</span>
      </Link>

      <div className="mt-10 grid grid-cols-2 gap-6">
        {CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            href={`/tests/${category.slug}`}
            className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-card-border shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div
              className="relative flex h-28 shrink-0 items-center justify-center overflow-hidden sm:h-44"
              style={{ background: category.gradient }}
            >
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 20%, #fff 0%, transparent 35%), radial-gradient(circle at 85% 75%, #fff 0%, transparent 30%)",
                }}
              />
              <CategoryIcon
                category={category.slug}
                className="relative h-14 w-14 text-white/90 transition-transform duration-300 group-hover:scale-110 sm:h-16 sm:w-16"
              />
            </div>

            <div className="flex flex-1 flex-col bg-card p-4 sm:p-6">
              <h2 className="min-h-10 text-sm font-semibold sm:min-h-0 sm:text-lg">{category.title}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-muted sm:mt-2 sm:text-sm">
                {category.description}
              </p>
              <span
                className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold sm:pt-4 sm:text-sm"
                style={{ color: category.accent }}
              >
                Voir les tests
                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </span>
            </div>

            <div
              className="h-1 w-full"
              style={{ background: category.gradient }}
            />
          </Link>
        ))}
      </div>

      <section className="mt-16 border-t border-card-border/60 pt-10">
        <h2 className="text-xl font-semibold tracking-tight">La liste complète des tests</h2>
        <ul className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {(tests ?? []).map((test) => (
            <li key={test.slug}>
              <Link href={`/tests/${test.slug}`} className="text-primary hover:underline">
                {test.title}
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-xl font-semibold tracking-tight">Quel test choisir ?</h2>
        <div className="mt-4 space-y-3 text-muted">
          <p>
            Pour mieux te connaître, commence par le test de personnalité express. Pour choisir un métier ou préparer une reconversion, la Boussole
            croise tes intérêts, tes valeurs et ce que tu sais faire.
          </p>
          <p>
            Avant une sélection, choisis le format que tu vas rencontrer : jugement situationnel,
            choix forcé ou échelle de type Big Five. Les tests de QI, TDAH et HPI donnent un repère,
            jamais un diagnostic.
          </p>
        </div>

        <h2 className="mt-12 text-xl font-semibold tracking-tight">Les guides de préparation</h2>
        <ul className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link href={`/guides/${guide.slug}`} className="text-primary hover:underline">
                {guide.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
