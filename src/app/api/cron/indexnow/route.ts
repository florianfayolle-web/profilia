import { NextResponse } from "next/server";
import sitemap from "@/app/sitemap";
import { isCronRequest } from "@/lib/cron-auth";
import { indexNowUrls, pingIndexNow } from "@/lib/indexnow";
import { SITE_URL } from "@/lib/site";

// Une fois par semaine (vercel.json) : annonce à IndexNow les pages du plan du site (tests, guides, articles).
// Au mieux par construction : un incident chez le moteur n'est pas une erreur de notre côté.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isCronRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const urls = indexNowUrls(await sitemap(), SITE_URL);
  const result = await pingIndexNow(urls);
  return NextResponse.json({ urls: urls.length, ...result });
}
