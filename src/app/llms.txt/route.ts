import { WITHDRAWN_SLUGS_FILTER } from "@/lib/withdrawn";
import { createAdminClient } from "@/lib/supabase/admin";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";
import type { Test } from "@/lib/types";

// /llms.txt: a short, plain description of the site and of its public pages
// for AI assistants and answer engines (llmstxt.org).
//
// Until 2026-12-18 this was a hand-written file in public/ that listed 8 of
// the 25 test pages and none of the 25 guides, so an assistant asked about a
// test of the site (TD-12, SOSIE 2, HPI...) had no line to match it with.
// The tests are now read from the database and the guides from lib/guides.ts
// (the same sources as the sitemap): a new test or guide appears by itself.
export const revalidate = 3600;

// Shown if the database cannot be read: the list of the old static file.
const FALLBACK_TESTS: Pick<Test, "slug" | "title">[] = [
  { slug: "qi", title: "Test de QI (adulte et enfant)" },
  { slug: "disc", title: "Test DISC" },
  { slug: "tdah", title: "Repérage TDAH adulte" },
  { slug: "big-five-express", title: "Test de personnalité express (Big Five)" },
  { slug: "orientation", title: "Test d'orientation (RIASEC) : profil et 5 premiers métiers gratuits" },
];

/** One line of plain text: no line break, no markdown bracket, cut at a word. */
function oneLine(text: string | null | undefined, max = 180): string {
  // no long dash in a published text (the owner's rule): " — " becomes " : "
  const flat = (text ?? "").replace(/\s+/g, " ").replace(/\s*[—–]\s*/g, " : ").replace(/[\[\]]/g, "").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 60))}…`;
}

async function activeTests(): Promise<Pick<Test, "slug" | "title" | "description">[] | null> {
  try {
    const { data, error } = await createAdminClient()
      .from("tests")
      .select("slug, title, description, created_at")
      .eq("is_active", true)
    .not("slug", "in", WITHDRAWN_SLUGS_FILTER)
      .order("created_at", { ascending: true })
      .returns<Pick<Test, "slug" | "title" | "description">[]>();
    return error || !data || data.length === 0 ? null : data;
  } catch {
    return null;
  }
}

export async function GET() {
  const tests = await activeTests();
  const testLines = (tests ?? FALLBACK_TESTS).map((t) => {
    const description = "description" in t ? oneLine(t.description as string) : "";
    return `- [${oneLine(t.title, 120)}](${SITE_URL}/tests/${t.slug})${description ? `: ${description}` : ""}`;
  });
  const guideLines = GUIDES.map((g) => `- [${oneLine(g.title, 140)}](${SITE_URL}/guides/${g.slug}): ${oneLine(g.metaDescription)}`);

  const body = [
    "# Profilia",
    "",
    "> Tests de personnalité, de QI et de profil cognitif en ligne, en français. Questions gratuites, rapport détaillé à 1,99 € par test ou abonnement à 9,99 €/mois.",
    "",
    "## Tests",
    `- [Tous les tests](${SITE_URL}/tests)`,
    `- [Tests de personnalité](${SITE_URL}/tests/personnalite) · [QI et santé mentale](${SITE_URL}/tests/qi-sante-mentale) · [Sélections pilote](${SITE_URL}/tests/pilote) · [Recrutement des grandes entreprises](${SITE_URL}/tests/grande-entreprise)`,
    ...testLines,
    `- [Agir, influencer, accepter (3 cercles, gratuit)](${SITE_URL}/trois-cercles)`,
    "",
    "## Guides",
    `- [Tous les guides](${SITE_URL}/guides)`,
    ...guideLines,
    "",
    "## Version détaillée",
    `- [llms-full.txt](${SITE_URL}/llms-full.txt)`,
    "",
    "## Ressources",
    `- [Blog](${SITE_URL}/blog)`,
    `- [Tarifs](${SITE_URL}/pricing)`,
    "",
    "## Remarque",
    "Les tests sont des outils d'auto-exploration, pas des diagnostics médicaux ou psychologiques.",
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
