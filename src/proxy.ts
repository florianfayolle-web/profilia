import { isWithdrawnPath } from "@/lib/withdrawn";
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const VISITED_COOKIE = "pf_visited";

// Search/social crawlers must keep seeing the real homepage, never a
// redirect into the quiz — matched loosely enough to also catch
// link-preview bots (Slack, WhatsApp, etc.), which don't retain cookies.
const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|slackbot|preview|lighthouse|inspectiontool|duckduckgo|storebot|curl|wget|monitor/i;
// The assistants' agents open a page on behalf of their user and several do not
// say "bot" (Claude-User, Perplexity-User, cohere-ai, Gemini-Deep-Research).
// Until 2026-12-18 they were redirected from the homepage into the quiz, a page
// robots.txt forbids them to read: an assistant asked about Profilia could not
// read its homepage. Same names as AI_CRAWLERS in app/robots.ts, plus the
// "-User/" ending these agents share (never part of a browser's user agent).
const AI_AGENT_UA =
  /chatgpt|gptbot|oai-search|perplexity|claude|anthropic|mistralai|cohere|gemini|duckassist|meta-external|applebot|google-|-user\//i;

export async function proxy(request: NextRequest) {
  // Withdrawn pages (and any action posted to them): gone, for everyone.
  if (isWithdrawnPath(request.nextUrl.pathname)) {
    return new NextResponse(
      `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Page retirée | Profilia</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 1.5rem;text-align:center"><h1>Cette page n'est plus disponible</h1><p><a href="/tests">Voir les tests</a></p></body></html>`,
      { status: 410, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } }
    );
  }

  // Always refresh the Supabase session first — the homepage redirect below
  // must not skip this (a session on the edge of expiring shouldn't have
  // its refresh delayed by a hop through the redirect).
  const sessionResponse = await updateSession(request);

  if (request.nextUrl.pathname === "/") {
    const userAgent = request.headers.get("user-agent") ?? "";
    const isBot = BOT_UA.test(userAgent) || AI_AGENT_UA.test(userAgent);
    const alreadyVisited = request.cookies.has(VISITED_COOKIE);
    // Any query string (e.g. ?account=deleted) means an intentional landing.
    const hasQuery = request.nextUrl.search !== "";
    const isNavigation = (request.headers.get("sec-fetch-mode") ?? "navigate") === "navigate";

    if (!isBot && !alreadyVisited && !hasQuery && isNavigation) {
      const redirectResponse = NextResponse.redirect(
        new URL("/tests/big-five-express/run", request.url)
      );
      // Carry over any session cookies updateSession just set, then add ours.
      sessionResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });
      redirectResponse.cookies.set(VISITED_COOKIE, "1", {
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
      return redirectResponse;
    }
  }

  return sessionResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
