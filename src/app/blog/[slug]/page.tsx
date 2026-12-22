import { getWithheldArticleSlugs } from "@/lib/withheld-articles";
import { WITHDRAWN_SLUGS_FILTER, mentionsWithdrawn } from "@/lib/withdrawn";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ArticleRow } from "@/lib/article-types";
import { formatArticleDate, themeOf, THEMES } from "@/lib/article-themes";
import { clipDescription, pageTitle } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { GUIDES } from "@/lib/guides";
import { Illustration, motifForArticle } from "@/components/illustration";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import type { Test } from "@/lib/types";

async function getPublishedArticle(slug: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle<ArticleRow>();
  return data && mentionsWithdrawn({ ...data, related_slugs: [] }) ? null : data;
}

export async function generateMetadata(
  props: PageProps<"/blog/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const article = await getPublishedArticle(slug);
  if (!article) return {};

  return {
    title: pageTitle(article.title),
    description: clipDescription(article.meta_description),
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      title: article.title,
      description: clipDescription(article.meta_description),
      url: `${SITE_URL}/blog/${article.slug}`,
      type: "article",
    },
  };
}

export default async function ArticlePage(props: PageProps<"/blog/[slug]">) {
  const { slug } = await props.params;
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const supabase = await createClient();
  const { data: relatedTests } = await supabase
    .from("tests")
    .select("slug, title, price_cents")
    .in("slug", article.related_slugs)
    .eq("is_active", true)
    .not("slug", "in", WITHDRAWN_SLUGS_FILTER)
    .returns<Pick<Test, "slug" | "title" | "price_cents">[]>();

  const orderedRelatedTests = article.related_slugs
    .map((s) => relatedTests?.find((t) => t.slug === s))
    .filter((t): t is Pick<Test, "slug" | "title" | "price_cents"> => !!t);

  // Deeper-content cross-link: each related test may also have a long-form
  // guide (format explanation, FAQ) — surface those too, not just the test
  // itself, so a reader who wants more than the quick take has somewhere
  // to go and the guide pages pick up inbound links from the blog.
  const relatedGuides = orderedRelatedTests
    .map((t) => GUIDES.find((g) => g.testSlug === t.slug))
    .filter((g): g is (typeof GUIDES)[number] => !!g);

  // Each article links to the next three of its category (wrapping round), so
  // every one of them gets links from its neighbours and none is a dead end.
  const { data: allSiblings } = await createAdminClient()
    .from("articles")
    .select("slug, title")
    .eq("status", "published")
    .eq("category", article.category)
    .order("published_at")
    .returns<Pick<ArticleRow, "slug" | "title">[]>();
  const withheld = await getWithheldArticleSlugs();
  const siblings = allSiblings?.filter((a) => !withheld.has(a.slug));
  const here = siblings?.findIndex((a) => a.slug === article.slug) ?? -1;
  const readNext =
    here < 0 ? [] : [1, 2, 3].map((n) => siblings![(here + n) % siblings!.length]).filter((a, i, all) => a.slug !== article.slug && all.indexOf(a) === i);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.meta_description,
    datePublished: article.published_at,
    dateModified: article.published_at,
    url: `${SITE_URL}/blog/${article.slug}`,
    mainEntityOfPage: `${SITE_URL}/blog/${article.slug}`,
    image: `${SITE_URL}/blog/${article.slug}/opengraph-image`,
    inLanguage: "fr-FR",
    author: { "@type": "Organization", name: "Profilia", url: SITE_URL },
    publisher: { "@type": "Organization", name: "Profilia", url: SITE_URL },
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: article.title, path: `/blog/${article.slug}` },
        ]}
      />

      <Link href="/blog" className="inline-block py-2.5 text-sm text-muted hover:text-foreground">
        ← Tout le blog
      </Link>

      <p className="mt-4 text-xs font-medium tracking-wide text-primary uppercase">
        <Link href={`/blog#${themeOf(article)}`} className="hover:underline">
          {THEMES.find((t) => t.key === themeOf(article))!.label}
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        {article.title}
      </h1>
      {article.published_at && (
        <p className="mt-2 text-sm text-muted-foreground">
          Publié le <time dateTime={article.published_at}>{formatArticleDate(article.published_at)}</time>
        </p>
      )}
      <div className="mt-6 overflow-hidden rounded-2xl border border-card-border">
        <Illustration
          motif={motifForArticle(article.category, article.slug)}
          seed={article.slug}
          className="aspect-[2/1]"
        />
      </div>
      <p className="mt-6 text-muted">{article.intro}</p>

      <div className="mt-10 space-y-10">
        {article.sections.map((section) => (
          <div key={section.heading}>
            <h2 className="text-xl font-semibold tracking-tight">
              {section.heading}
            </h2>
            <div className="mt-3 space-y-3">
              {section.body.map((paragraph, i) => (
                <p key={i} className="text-muted">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {orderedRelatedTests.length > 0 && (
        <div className="mt-12 rounded-xl border border-primary/30 bg-card p-6">
          <p className="font-medium">Envie d&apos;essayer par toi-même ?</p>
          <div className="mt-4 flex flex-col gap-3">
            {orderedRelatedTests.map((test) => (
              <Link
                key={test.slug}
                href={`/tests/${test.slug}`}
                className="flex items-center justify-between rounded-lg border border-card-border bg-background px-4 py-3 text-sm transition hover:border-primary/40"
              >
                <span className="font-medium">{test.title}</span>
                <span className="text-muted">
                  {test.price_cents === 0 ? "Gratuit →" : "Découvrir →"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {readNext.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium text-foreground/80">À lire aussi</p>
          <div className="mt-3 flex flex-col gap-2">
            {readNext.map((a) => (
              <Link key={a.slug} href={`/blog/${a.slug}`} className="text-sm text-primary hover:underline">
                {a.title} →
              </Link>
            ))}
          </div>
        </div>
      )}

      {relatedGuides.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium text-foreground/80">
            Pour aller plus loin
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {relatedGuides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="text-sm text-primary hover:underline"
              >
                {guide.title} →
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
