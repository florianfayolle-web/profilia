import { createCipheriv, createDecipheriv, createHash, createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PcmKey, PcmPhaseEntry, PcmTypeEntry } from "@/lib/assessments/types";

// An invitation must not give away the inviter's result page, and that page's
// address is the attempt id: the link carries the id encrypted instead.
const key = () => createHash("sha256").update(`duo:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest();

export function duoToken(attemptId: string): string {
  const k = key();
  const iv = createHmac("sha256", k).update(attemptId).digest().subarray(0, 12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([cipher.update(Buffer.from(attemptId.replace(/-/g, ""), "hex")), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function readDuoToken(token: string): string | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length !== 44) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const hex = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("hex");
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
  } catch {
    return null;
  }
}

// Key of a paid pair inside the inviter's attempts.result._duo. A hash, so the
// stored result never contains the other person's attempt id.
export const duoKey = (attemptId: string) => createHash("sha256").update(attemptId).digest("hex").slice(0, 16);

export type DuoSide = {
  baseKey: PcmKey;
  baseType: PcmTypeEntry;
  phaseType: PcmTypeEntry;
  phaseInfo: PcmPhaseEntry;
  _duo?: Record<string, { cents: number; at: string }>;
};

// A « Six façons » attempt by id, or null for anything else.
export async function getPcmAttempt(attemptId: string) {
  const { data } = await createAdminClient()
    .from("attempts")
    .select("id, guest_email, result, tests!inner(slug)")
    .eq("id", attemptId)
    .eq("tests.slug", "pcm")
    .maybeSingle();
  const result = data?.result as DuoSide | undefined;
  if (!data || !result?.baseKey) return null;
  return { id: data.id as string, email: data.guest_email as string | null, result };
}
