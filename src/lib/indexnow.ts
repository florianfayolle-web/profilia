// IndexNow (https://www.indexnow.org/documentation) : annonce à Bing, et aux moteurs qui partagent son flux,
// qu'une page existe ou a changé, sans attendre leur prochain passage. Google n'y participe pas. L'intérêt
// principal : la recherche des assistants (ChatGPT notamment) s'appuie largement sur l'index de Bing.
//
// La propriété du site est prouvée par un fichier texte à la racine, dont le nom et le contenu sont la clé
// (public/<clé>.txt). La clé n'est pas un secret : elle est publiée exprès.
import type { MetadataRoute } from "next";

export const INDEXNOW_KEY = "953bfefed47d8cafb907ca93ecb595b9";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_TIMEOUT_MS = 5000;
/** Le protocole accepte 10 000 adresses par envoi ; on reste bien en dessous. */
export const INDEXNOW_BATCH = 500;

export type IndexNowPayload = { host: string; key: string; keyLocation: string; urlList: string[] };

/**
 * Les adresses du plan du site à annoncer pour `siteUrl`, les plus prioritaires d'abord, sans doublon.
 * Tout ce qui n'est pas en https sur l'hôte du site est écarté : IndexNow répond 422 sinon, et un
 * déploiement de prévisualisation ou un poste local ne doit jamais être annoncé.
 */
export function indexNowUrls(entries: MetadataRoute.Sitemap, siteUrl: string): string[] {
  let host: string;
  try {
    const site = new URL(siteUrl);
    if (site.protocol !== "https:") return [];
    host = site.hostname;
  } catch {
    return [];
  }
  const kept: { url: string; priority: number }[] = [];
  for (const e of entries) {
    let u: URL;
    try {
      u = new URL(e.url);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" || u.hostname !== host) continue;
    kept.push({ url: u.toString(), priority: e.priority ?? 0.5 });
  }
  kept.sort((a, b) => b.priority - a.priority);
  const out: string[] = [];
  for (const k of kept) {
    if (!out.includes(k.url)) out.push(k.url);
    if (out.length >= INDEXNOW_BATCH) break;
  }
  return out;
}

/** Le corps JSON d'un envoi, ou null s'il n'y a rien de valable à envoyer. */
export function buildIndexNowPayload(urls: readonly string[]): IndexNowPayload | null {
  if (urls.length === 0) return null;
  const host = new URL(urls[0]).hostname;
  return { host, key: INDEXNOW_KEY, keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`, urlList: [...urls] };
}

export type PingResult = { ok: boolean; status?: number; skipped?: string; error?: string };

/**
 * Envoie la liste à IndexNow. Au mieux par construction : ne lève jamais d'erreur et n'attend pas plus que
 * le délai. 200 et 202 (validation de la clé en attente) sont des succès.
 */
export async function pingIndexNow(
  urls: readonly string[],
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PingResult> {
  try {
    const payload = buildIndexNowPayload(urls);
    if (!payload) return { ok: false, skipped: "aucune adresse valable" };
    const doFetch = opts.fetchImpl ?? globalThis.fetch;
    const res = await doFetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(opts.timeoutMs ?? INDEXNOW_TIMEOUT_MS),
    });
    return { ok: res.status === 200 || res.status === 202, status: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
