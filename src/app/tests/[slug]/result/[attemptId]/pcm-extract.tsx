// Free extract of a locked « Six façons » report: real text about the
// visitor's own base. The current phase, stress and ranking are never passed
// to this component, so they cannot leak into the page.
export type PcmExtractData = {
  name: string;
  citation: string;
  perception: string;
  talents: string;
};

const LOCKED = [
  ["Ta phase actuelle", "Ce que tu vis en ce moment, et si c'est différent de ta base."],
  ["Ce qui te met sous stress", "Les premiers signes, ceux que ton entourage voit avant toi."],
  ["Ce dont tu as besoin maintenant", "Et la phrase à dire à tes proches pour l'obtenir."],
  ["Ton classement des 6 profils", "Tes scores, ton quotidien et l'indice de fiabilité de tes réponses."],
];

export function PcmExtract({ data, price }: { data: PcmExtractData; price: string }) {
  return (
    <>
      <div className="rounded-2xl border border-card-border bg-card p-6 shadow-sm">
        <div className="text-center">
          <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Ta base de personnalité
          </span>
          <p className="mt-3 text-3xl font-bold text-foreground">{data.name}</p>
          <p className="mt-2 text-sm italic text-muted">{data.citation}</p>
        </div>
        <p className="mt-5 text-sm font-semibold">Comment tu perçois le monde</p>
        <p className="mt-1 text-sm text-foreground/80">{data.perception}</p>
        <p className="mt-4 text-sm font-semibold">Tes talents</p>
        <p className="mt-1 text-sm text-foreground/80">{data.talents}</p>
      </div>

      {/* The pay button sits more than a screen below on a phone. */}
      <a
        href="#debloquer"
        className="mt-4 block rounded-full bg-primary px-6 py-3 text-center text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
      >
        Voir ma phase et mon stress, {price}
      </a>

      <div className="mt-6 rounded-2xl border border-card-border bg-card p-6">
        <p className="text-base font-semibold">Ce que ton rapport te dit ensuite</p>
        <ul className="mt-4 space-y-4">
          {LOCKED.map(([title, hook], i) => (
            <li key={title} className="flex items-start gap-3">
              <span aria-hidden="true">🔒</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{title}</span>
                <span className="block text-sm text-muted">{hook}</span>
                <span aria-hidden="true" className="mt-2 block h-2 select-none overflow-hidden rounded-full bg-card-border/60">
                  <span className="block h-full rounded-full bg-primary/60 blur-[2px]" style={{ width: `${[76, 54, 66, 45][i]}%` }} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
