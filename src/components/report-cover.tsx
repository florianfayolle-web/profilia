import { SITE_NAME } from "@/lib/site";

/* eslint-disable @next/next/no-img-element -- printed pages need the file already loaded, not lazy */
function Logo({ className }: { className: string }) {
  return <img src="/brand/profilia-logo.svg" alt={SITE_NAME} width={438} height={114} className={className} />;
}

// First page of the PDF export: hidden on screen (see .report-cover).
const COVER = {
  fr: {
    locale: "fr-FR",
    kicker: "Rapport personnel",
    edited: "Édité le",
    how: "Comment lire ce rapport",
    tips: [
      "Ce résultat est un repère, pas un jugement sur ta valeur.",
      "Il reflète tes réponses du moment : la fatigue ou le stress peuvent le faire varier.",
      "Compare-le à des situations que tu as vécues et à l’avis de tes proches.",
    ],
    footer:
      "Document confidentiel, à usage personnel. Outil d’entraînement et de découverte de soi, qui ne remplace pas l’avis d’un professionnel.",
  },
  en: {
    locale: "en-GB",
    kicker: "Personal report",
    edited: "Issued on",
    how: "How to read this report",
    tips: [
      "This result is a guide, not a judgement of your worth.",
      "It reflects your answers on the day: tiredness or stress can change it.",
      "Compare it with situations you have lived and with what people close to you say.",
    ],
    footer:
      "Confidential document, for personal use. A practice and self-discovery tool that does not replace professional advice.",
  },
};

export function ReportCover({ title, name, language }: { title: string; name: string | null; language?: string }) {
  const t = language === "en" ? COVER.en : COVER.fr;
  const date = new Intl.DateTimeFormat(t.locale, { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date());

  return (
    <section className="report-cover">
      <Logo className="h-auto w-36" />

      <div className="my-auto">
        <div className="h-1.5 w-20 rounded-full bg-primary" />
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.25em] text-muted-foreground">{t.kicker}</p>
        <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">{title}</h2>
        {name && <p className="mt-6 text-2xl text-foreground">{name}</p>}
        <p className="mt-2 text-muted">
          {t.edited} {date}
        </p>
      </div>

      <div className="rounded-2xl border border-card-border p-6">
        <p className="font-semibold">{t.how}</p>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          {t.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">{t.footer} profilia-test.fr</p>
    </section>
  );
}

// Repeats the logo at the top of every printed page after the cover: a table
// header is the only repeating element browsers never lay over the content.
export function ReportFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <table className="report-frame">
      <thead>
        <tr>
          <td>
            <div className="mb-6 flex items-center justify-between gap-4 border-b-2 border-primary pb-2">
              <Logo className="h-auto w-20" />
              <span className="text-right text-xs font-medium text-muted-foreground">{title}</span>
            </div>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>{children}</td>
        </tr>
      </tbody>
    </table>
  );
}
