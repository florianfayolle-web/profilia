import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTestAccess } from "@/lib/access";
import { formatPrice, type Test } from "@/lib/types";
import { createTestCheckoutSession } from "@/app/actions/checkout";
import { ConsentCheckoutButton } from "@/components/consent-checkout-button";
import { PaymentPendingNotice } from "@/components/payment-pending";
import { clipDescription, clipTitle, pageTitle } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { getTestThemeStyle } from "@/lib/test-theme";
import { GUIDES } from "@/lib/guides";
import { getCategory, getTestCategory } from "@/lib/test-category";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import { DiscWheel8Profiles } from "@/components/disc-wheel-8-profiles";

const getTestBySlug = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tests")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle<Test>();
  return data;
});

const getActiveTests = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tests")
    .select("slug, title")
    .eq("is_active", true)
    .returns<Pick<Test, "slug" | "title">[]>();
  return data ?? [];
});

const SEO_TITLES: Record<string, string> = {
  qi: "Test de QI gratuit : 60 questions + courbe de Gauss",
  disc: "Test DISC gratuit : trouve ton profil (8 profils)",
  tdah: "Test TDAH adulte gratuit : questionnaire DSM-5",
  hpi: "Test HPI gratuit : suis-je haut potentiel ?",
  "big-five-express": "Test de personnalité gratuit (Big Five) en 5 min",
  orientation: "Test d'orientation gratuit : quel métier pour toi ?",
  pcm: "Test Process Com gratuit en ligne (PCM) : ton profil",
  "td12-fr": "Test TD-12 en ligne : 110 situations, questions gratuites",
  "type-cognitif-16": "Test des 16 personnalités (type MBTI) gratuit",
  "personnalite-50": "Test « Qui suis-je ? » : 50 paires, 5 dimensions",
  "sosie2-fr": "Test de personnalité pilote inspiré du SOSIE 2",
  "adapt-fr": "Test de personnalité pilote inspiré de l'ADAPT",
  "sosie2-en": "Pilot Personality Test inspired by SOSIE 2",
  "adapt-en": "Pilot Personality Test inspired by ADAPT",
};

// Questions people actually ask (search engines and AI assistants quote
// these), answered from what the test really does. Shown on the page and in
// its FAQPage data.
const SLUG_FAQ: Record<string, { question: string; answer: string }[]> = {
  orientation: [
    {
      question: "Quel métier est fait pour moi ?",
      answer:
        "La Boussole croise les activités qui t'attirent, tes centres d'intérêt, tes valeurs et ce que tu sais déjà faire, puis classe 122 métiers par compatibilité. Tu obtiens ton profil sur les 6 dimensions RIASEC et tes 5 premiers métiers gratuitement. Ce classement donne des pistes à vérifier sur le terrain, il ne décide pas à ta place.",
    },
    {
      question: "Qu'est-ce que le modèle RIASEC ?",
      answer:
        "Six familles d'intérêts professionnels : Réaliste, Investigateur, Artistique, Social, Entreprenant et Conventionnel. Tes trois dominantes forment ton code. C'est le modèle utilisé par la plupart des questionnaires d'orientation, dont ceux de l'Onisep. Ce test s'en inspire, sans affiliation.",
    },
    {
      question: "Ce test convient-il à une reconversion ?",
      answer:
        "Oui. Le résultat se lit de deux façons : lycée ou post-bac, ou reconversion professionnelle, avec des conseils, des formations courtes et un classement des métiers adaptés à ta situation.",
    },
  ],
  pcm: [
    {
      question: "Est-ce le test Process Communication officiel ?",
      answer:
        "Non. « Six façons d'habiter sa vie » est un test original inspiré du modèle de Taibi Kahler, sans affiliation ni reproduction du questionnaire officiel. Le modèle officiel s'évalue avec un questionnaire validé, dépouillé par un professionnel certifié.",
    },
    {
      question: "Quels sont les 6 profils ?",
      answer:
        "Empathique, Travaillomane, Persévérant, Rêveur, Rebelle et Promoteur. Chacun a sa façon de percevoir le monde, ses talents, ses besoins et ses réactions sous stress. Tout le monde porte les six, dans un ordre différent.",
    },
    {
      question: "Quelle différence entre la base et la phase ?",
      answer:
        "La base est ta façon durable de percevoir le monde. La phase est le registre dans lequel tu vis en ce moment : elle indique tes besoins actuels et ce qui te met sous stress. Les deux peuvent être identiques ou différentes.",
    },
  ],
  "td12-fr": [
    {
      question: "Est-ce le TD-12 officiel ?",
      answer:
        "Non. C'est un outil d'entraînement inspiré du format TD-12, avec des situations originales. Il ne reproduit aucun test propriétaire et n'est affilié à aucune compagnie.",
    },
    {
      question: "Comment se préparer au TD-12 ?",
      answer:
        "Réponds comme tu agirais vraiment, en gardant la même logique du début à la fin : des situations de contrôle vérifient la cohérence de tes réponses. S'entraîner permet surtout de découvrir le format et de ne pas être surpris le jour J.",
    },
  ],
  qi: [
    {
      question: "Ce test donne-t-il un QI officiel ?",
      answer:
        "Non. Il donne un score indicatif sur l'échelle habituelle (moyenne 100, écart-type 15). Seul un psychologue, avec un outil étalonné comme les échelles de Wechsler, peut mesurer un QI.",
    },
    {
      question: "Combien de questions et combien de temps ?",
      answer:
        "La version adulte compte 60 questions sur 8 domaines : numérique, verbal, spatial, déductif, inductif, attention, organisation et raisonnement mécanique, avec environ 45 minutes. Les versions enfant (6-8, 9-11 et 12-14 ans) comptent 40 questions.",
    },
    {
      question: "Quel est un QI moyen ?",
      answer:
        "Sur une échelle étalonnée, la moyenne est de 100 et environ deux personnes sur trois se situent entre 85 et 115. Un score de 130 ou plus concerne à peu près 2 % de la population.",
    },
  ],
};

const SEO_DESCRIPTIONS: Record<string, string> = {
  pcm: "Test PCM en ligne inspiré de la Process Com : 72 questions gratuites, ta base de personnalité offerte parmi 6 profils. Sans compte, résultat immédiat.",
  "td12-fr": "Entraîne-toi au TD-12 en ligne : 110 mises en situation « Profil Pilote », questions gratuites, rapport détaillé à 1,99 €. Outil non officiel.",
};

// Shown next to the start button: knowing the length up front, and that a
// pause is possible, is what gets a long questionnaire finished.
const LENGTH_NOTE: Record<string, string> = {
  pcm: "72 questions, environ 9 minutes.",
  orientation: "88 propositions, environ 10 minutes.",
  "td12-fr": "110 situations, compte 25 à 30 minutes.",
  qi: "60 questions en version adulte (40 pour les enfants), jusqu'à 45 minutes.",
};

export async function generateMetadata(
  props: PageProps<"/tests/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const test = await getTestBySlug(slug);
  if (!test) return {};

  // Search-intent titles for the tests people actually google ("gratuit"
  // is the highest-volume modifier); the page <h1> keeps the full name.
  const seoTitle = SEO_TITLES[test.slug] ?? clipTitle(test.title);

  return {
    title: pageTitle(seoTitle),
    description: SEO_DESCRIPTIONS[test.slug] ?? clipDescription(test.description),
    alternates: { canonical: `/tests/${test.slug}` },
    openGraph: {
      title: test.title,
      description: clipDescription(test.description),
      url: `${SITE_URL}/tests/${test.slug}`,
      type: "website",
    },
  };
}

export default async function TestDetailPage(
  props: PageProps<"/tests/[slug]">
) {
  const { slug } = await props.params;
  const searchParams = await props.searchParams;
  const paymentJustSucceeded = searchParams.checkout === "success";
  const previewDone = searchParams.preview === "done";

  const test = await getTestBySlug(slug);

  if (!test) {
    notFound();
  }

  const access = await getTestAccess(
    test.id,
    test.price_cents,
    test.included_in_subscription
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: test.title,
    description: test.description,
    offers: {
      "@type": "Offer",
      price: (test.price_cents / 100).toFixed(2),
      priceCurrency: test.currency.toUpperCase(),
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/tests/${test.slug}`,
    },
  };

  // Generic but test-accurate FAQ, generated from this test's own
  // price/access fields rather than hand-written per test (20+ tests) —
  // gives every /tests/[slug] page an FAQPage rich-result opportunity,
  // which only the category hub pages had until now.
  const noFreeHeadline = ["forced_choice_pair", "forced_choice_quad", "adhd_screener"].includes(test.format);
  const freeFact = ["logic_mcq", "situational_judgment"].includes(test.format) ? "ton point le plus fort" : "ton profil principal";
  const testFaq = [
    {
      question: "Ce test est-il gratuit ?",
      answer:
        test.format === "orientation_riasec"
          ? "Les 88 propositions, ton profil sur les 6 dimensions et tes 5 premiers métiers sont gratuits, sans carte bancaire. La liste complète des métiers classés et le rapport PDF sont optionnels (1,99 €, une seule fois)."
          : test.price_cents === 0 && test.format === "bipolar_pairs"
          ? "Oui, les questions et ton profil principal sont gratuits, sans carte bancaire. Le détail complet de tes dimensions et le rapport PDF sont optionnels (1,99 €)."
          : test.price_cents === 0
          ? "Oui, toutes les questions et ton résultat complet sont gratuits, sans carte bancaire."
          : `${noFreeHeadline ? "Les questions sont gratuites." : `Les questions sont gratuites et ${freeFact} est offert.`} Seul le rapport détaillé est payant (${formatPrice(test.price_cents, test.currency)})${test.included_in_subscription ? ", ou inclus dans l'abonnement illimité" : ""}.`,
    },
    {
      question: "Faut-il créer un compte pour passer ce test ?",
      answer:
        test.price_cents === 0
          ? "Non : tu réponds sans compte, une simple adresse email suffit pour voir ton résultat (ou ton profil principal pour le test express)."
          : "Tu peux répondre à toutes les questions sans créer de compte. Un compte gratuit est seulement nécessaire pour voir et débloquer ton rapport détaillé à la fin.",
    },
    {
      question: "Puis-je repasser ce test plus tard ?",
      answer:
        "Oui, autant de fois que tu veux. Le contenu ne change pas, mais garde en tête que ton contexte du jour (fatigue, humeur, familiarité avec le format) peut légèrement influencer le résultat d'une fois sur l'autre.",
    },
    ...(SLUG_FAQ[test.slug] ?? []),
  ];

  const category = getCategory(getTestCategory(test.slug));
  const relatedTests = category
    ? (await getActiveTests())
        .filter(
          (t) => t.slug !== test.slug && getTestCategory(t.slug) === category.slug
        )
        .slice(0, 4)
    : [];

  // Articles are not readable with the public key.
  const { data: articles } = await createAdminClient()
    .from("articles")
    .select("slug, title")
    .eq("status", "published")
    .contains("related_slugs", [test.slug])
    .order("published_at", { ascending: false })
    .limit(4);

  return (
    <div
      className="mx-auto max-w-2xl px-6 py-16"
      style={getTestThemeStyle(test.slug)}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: testFaq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          }),
        }}
      />
      {category && (
        <BreadcrumbJsonLd
          items={[
            { name: "Tous les tests", path: "/tests" },
            { name: category.title, path: `/tests/${category.slug}` },
            { name: test.title, path: `/tests/${test.slug}` },
          ]}
        />
      )}
      {category && (
        <p className="text-sm text-muted">
          <Link href="/tests" className="hover:text-foreground">
            Tous les tests
          </Link>
          {" / "}
          <Link href={`/tests/${category.slug}`} className="hover:text-foreground">
            {category.title}
          </Link>
        </p>
      )}
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{test.title}</h1>
      {test.slug === "disc" && (
        <div className="mx-auto mt-6 max-w-xs">
          <DiscWheel8Profiles className="w-full" />
        </div>
      )}
      <p className="mt-4 whitespace-pre-line text-muted">
        {test.description}
      </p>
      {(() => {
        const guide = GUIDES.find((g) => g.testSlug === test.slug);
        return guide ? (
          <Link
            href={`/guides/${guide.slug}`}
            className="mt-3 inline-block text-sm text-primary hover:underline"
          >
            Lire le guide : comment se déroule ce test et comment s&apos;y
            préparer →
          </Link>
        ) : null;
      })()}

      <div className="mt-10 rounded-xl border border-card-border bg-card p-6">
        {LENGTH_NOTE[test.slug] && (
          <p className="mb-3 text-sm font-medium">
            {LENGTH_NOTE[test.slug]} Ta progression reste sur cet appareil : tu peux reprendre pendant 48 h.
          </p>
        )}
        {access.hasAccess ? (
          <>
            <p className="text-sm text-muted">
              {access.isFree
                ? test.format === "orientation_riasec"
                  ? "Questions, profil et 5 premiers métiers gratuits. Liste complète et PDF : 1,99 €, en option."
                  : "Ce test est gratuit."
                : access.hasActiveSubscription
                  ? "Inclus dans ton abonnement."
                  : "Tu as déjà débloqué ce test."}
            </p>
            <Link
              href={`/tests/${test.slug}/run`}
              className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
            >
              Commencer le test
            </Link>
          </>
        ) : paymentJustSucceeded ? (
          <PaymentPendingNotice />
        ) : previewDone ? (
          <>
            <p className="font-medium">
              Alors, qu&apos;est-ce que tu en penses ?
            </p>
            <p className="mt-1 text-sm text-muted">
              Tu viens de voir un aperçu de {test.title}. Débloque le test
              complet pour découvrir ton profil en détail, avec un rapport
              complet par dimension.
            </p>
            <p className="mt-4 text-sm text-muted">
              Prix pour débloquer ce test :{" "}
              <span className="font-medium text-foreground">
                {formatPrice(test.price_cents, test.currency)}
              </span>
            </p>
            <div className="mt-4 flex flex-wrap items-start gap-3">
              <div className="max-w-xs">
                <ConsentCheckoutButton
                  action={createTestCheckoutSession.bind(null, test.slug, undefined)}
                  label="Débloquer ce test"
                  className="w-full rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
                />
              </div>
              {test.included_in_subscription && (
                <Link
                  href="/pricing"
                  className="rounded-full border border-card-border px-6 py-2.5 text-sm font-medium transition hover:border-primary/40"
                >
                  Voir l&apos;abonnement illimité
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">
              Réponds à toutes les questions gratuitement, sans engagement : seul ton rapport complet est payant, à la fin.
            </p>
            <Link
              href={`/tests/${test.slug}/run`}
              className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
            >
              Commencer le test
            </Link>
          </>
        )}
      </div>

      {test.slug === "pcm" && (
        <div className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">
            Test Process Com (PCM) en ligne : les 6 profils
          </h2>
          <p className="mt-3 text-sm text-muted">
            La Process Com décrit six façons de percevoir le monde. Nous les avons tous les six en nous, dans
            un ordre propre à chacun : le premier est la base. Le test te la révèle gratuitement.
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {[
              ["Empathique", "perçoit par les émotions : l'ambiance, le lien, l'attention aux autres."],
              ["Travaillomane", "perçoit par la pensée : les faits, l'organisation, le travail bien structuré."],
              ["Persévérant", "perçoit par les opinions : les convictions, l'engagement, la loyauté."],
              ["Rêveur", "perçoit par l'imagination : le calme, le recul, la réflexion intérieure."],
              ["Rebelle", "perçoit par les réactions : le jeu, l'humour, la spontanéité."],
              ["Promoteur", "perçoit par l'action : le défi, l'initiative, le goût du risque."],
            ].map(([name, text]) => (
              <li key={name}>
                <span className="font-semibold">{name}</span> <span className="text-muted">{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            Et à deux ? Depuis ton résultat, invite une autre personne : vous comparez vos deux bases, et le
            rapport à deux (4,99 €) explique ce qui vous fait vous braquer et comment vous parler.
          </p>
        </div>
      )}

      <div className="mt-12 border-t border-card-border/60 pt-10">
        <h2 className="text-xl font-semibold tracking-tight">Questions fréquentes</h2>
        <div className="mt-5 space-y-5">
          {testFaq.map((item) => (
            <div key={item.question}>
              <h3 className="font-medium">{item.question}</h3>
              <p className="mt-1 text-sm text-muted">{item.answer}</p>
            </div>
          ))}
        </div>
      </div>

      {relatedTests.length > 0 && category && (
        <div className="mt-10">
          <h2 className="text-sm font-semibold text-muted-foreground">
            Autres tests dans {category.title.toLowerCase()}
          </h2>
          <ul className="mt-3 space-y-2">
            {relatedTests.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/tests/${t.slug}`}
                  className="text-sm text-primary hover:underline"
                >
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!!articles?.length && (
        <div className="mt-10">
          <h2 className="text-sm font-semibold text-muted-foreground">Sur le même sujet</h2>
          <ul className="mt-3 space-y-2">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={`/blog/${a.slug}`} className="text-sm text-primary hover:underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
