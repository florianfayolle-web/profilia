// Tests taken offline on purpose. Their rows and results stay in the database,
// but nothing about them is listed, playable, sold or shown any more.
// No import here: this file is also used by src/proxy.ts.
export const WITHDRAWN_TEST_SLUGS: readonly string[] = ["pcm"];

/** For Supabase: .not("slug", "in", WITHDRAWN_SLUGS_FILTER) */
export const WITHDRAWN_SLUGS_FILTER = `(${WITHDRAWN_TEST_SLUGS.join(",")})`;

export const isWithdrawnTest = (slug: string | null | undefined) =>
  !!slug && WITHDRAWN_TEST_SLUGS.includes(slug);

const WITHDRAWN_PATHS = [
  ...WITHDRAWN_TEST_SLUGS.map((slug) => `/tests/${slug}`),
  "/duo",
  "/guides/test-process-communication",
];

export function isWithdrawnPath(pathname: string): boolean {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {}
  path = path.toLowerCase().replace(/\/{2,}/g, "/");
  return WITHDRAWN_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

const WITHDRAWN_TERMS = /pcm|process[\s\u00a0-]*com|kahler|travaillomane/i;

/** True if any text of the article (title, body, address...) names the withdrawn model. */
export const mentionsWithdrawn = (article: unknown) => WITHDRAWN_TERMS.test(JSON.stringify(article ?? ""));
