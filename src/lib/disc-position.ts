import type { DiscKey } from "@/lib/assessments/types";

// Where someone sits on the 8-profile wheel, from the four style scores (0..1).
// Same geometry as scoreDisc() in assessments/scoring.ts: D top-right, I
// bottom-right, S bottom-left, C top-left, one 45° sector per profile.
// Needed for results saved before the profile name was stored with them.
export const WHEEL_PROFILES = [
  "Planificateur", "Pilote", "Entraîneur", "Animateur",
  "Pacificateur", "Conseiller", "Protecteur", "Analyste",
];
const ANGLES: Record<DiscKey, number> = { D: 45, I: 135, S: 225, C: 315 };
const PURE: Record<DiscKey, string> = { D: "Pilote", I: "Animateur", S: "Conseiller", C: "Analyste" };

export function discPosition(scores: Record<DiscKey, number>, stored?: string) {
  const keys = Object.keys(ANGLES) as DiscKey[];
  let x = 0;
  let y = 0;
  for (const k of keys) {
    const net = (scores[k] - 0.5) * 2;
    x += net * Math.sin((ANGLES[k] * Math.PI) / 180);
    y += net * Math.cos((ANGLES[k] * Math.PI) / 180);
  }
  const deg = ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
  const values = keys.map((k) => scores[k]);
  // Four styles close together: named after the strongest one, not a blend.
  const balanced = Math.max(...values) - Math.min(...values) <= 0.075;
  const top = [...keys].sort((a, b) => scores[b] - scores[a])[0];
  const archetype = stored ?? (balanced ? PURE[top] : WHEEL_PROFILES[Math.round(deg / 45) % 8]);
  const sector = WHEEL_PROFILES.indexOf(archetype);
  return {
    archetype,
    // The dot never leaves the highlighted sector (balanced profiles).
    deg: Math.round(deg / 45) % 8 === sector ? deg : sector * 45,
    strength: Math.min(1, Math.hypot(x, y)),
  };
}
