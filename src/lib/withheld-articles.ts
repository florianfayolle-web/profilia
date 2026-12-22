import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { mentionsWithdrawn } from "@/lib/withdrawn";

// Published articles that name a withdrawn test: hidden from every list and
// from the sitemap until they are rewritten (their own page returns a 404).
export const getWithheldArticleSlugs = cache(async (): Promise<Set<string>> => {
  const { data, error } = await createAdminClient()
    .from("articles")
    .select("slug, title, meta_description, intro, sections")
    .eq("status", "published");
  if (error) throw error;
  return new Set((data ?? []).filter(mentionsWithdrawn).map((a) => a.slug as string));
});
