import { getWithheldArticleSlugs } from "@/lib/withheld-articles";
import Link from "next/link";
import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { Illustration, motifForArticle } from "@/components/illustration";
import type { ArticleRow } from "@/lib/article-types";
import { formatArticleDate, themeOf, THEMES } from "@/lib/article-themes";

export const metadata: Metadata = {
  title: "Blog : tests de personnalité, recrutement et jeux entre amis",
  description:
    "Articles sur l'utilisation des tests de personnalité en recrutement, et des idées pour en faire un moment amusant entre amis ou en famille.",
  alternates: { canonical: "/blog" },
};

function ArticleDate({ at }: { at: string | null }) {
  if (!at) return null;
  return (
    <time dateTime={at} className="block text-xs text-muted-foreground">
      {formatArticleDate(at)}
    </time>
  );
}

export default async function BlogIndexPage() {
  const supabase = createAdminClient();
  const { data: allArticles } = await supabase
    .from("articles")
    .select("slug, category, title, meta_description, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .returns<Pick<ArticleRow, "slug" | "category" | "title" | "meta_description" | "published_at">[]>();
  const withheld = await getWithheldArticleSlugs();
  const articles = allArticles?.filter((a) => !withheld.has(a.slug));

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Le blog</h1>
      <p className="mt-3 text-muted">
        Tests de personnalité en recrutement, et idées pour en faire un
        moment amusant entre amis ou en famille.
      </p>

      <nav aria-label="Thèmes" className="mt-6 flex flex-wrap gap-2">
        {THEMES.map((theme) => (
          <a
            key={theme.key}
            href={`#${theme.key}`}
            className="rounded-full border border-card-border px-3 py-1.5 text-sm transition hover:border-primary/40"
          >
            {theme.label}
          </a>
        ))}
      </nav>

      <section className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight">Les derniers articles</h2>
        <div className="mt-5 space-y-4">
          {(articles ?? []).slice(0, 6).map((article) => (
            <Link
              key={article.slug}
              href={`/blog/${article.slug}`}
              className="flex flex-col overflow-hidden rounded-xl border border-card-border bg-card transition hover:border-primary/40 hover:shadow-sm sm:flex-row"
            >
              <div className="sm:w-56 sm:shrink-0">
                <Illustration
                  motif={motifForArticle(article.category, article.slug)}
                  seed={article.slug}
                  className="h-full min-h-28"
                />
              </div>
              <div className="p-5">
                <ArticleDate at={article.published_at} />
                <h3 className="mt-1 text-lg font-medium">{article.title}</h3>
                <p className="mt-2 text-sm text-muted">{article.meta_description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {THEMES.map((theme) => {
        const list = (articles ?? []).filter((a) => themeOf(a) === theme.key);
        if (list.length === 0) return null;

        return (
          <section key={theme.key} id={theme.key} className="mt-12 scroll-mt-20">
            <h2 className="text-xl font-semibold tracking-tight">
              {theme.label} <span className="text-sm font-normal text-muted">({list.length})</span>
            </h2>
            <ul className="mt-4 divide-y divide-card-border/60">
              {list.map((article) => (
                <li key={article.slug}>
                  <Link href={`/blog/${article.slug}`} className="block py-3 hover:text-primary">
                    <span className="block text-sm font-medium">{article.title}</span>
                    <ArticleDate at={article.published_at} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
