import { timingSafeEqual } from "node:crypto";

// Vercel appelle les tâches planifiées avec `Authorization: Bearer $CRON_SECRET`. Fermé par défaut : sans
// secret dans l'environnement, rien ne correspond, pas même le « Bearer undefined » d'une chaîne mal formée.
export function isCronRequest(request: Request, secret: string | undefined = process.env.CRON_SECRET): boolean {
  if (typeof secret !== "string" || secret.length === 0) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
