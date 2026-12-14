// The blog's two stored categories are too coarse to browse 90+ articles:
// the theme is read from the title and slug, so new articles class themselves.
export const THEMES = [
  { key: "recrutement", label: "Recrutement et entretien" },
  { key: "comprendre", label: "Comprendre les tests et son profil" },
  { key: "orientation", label: "Orientation et reconversion" },
  { key: "travail", label: "Travail et équipe" },
  { key: "famille", label: "Couple et famille" },
  { key: "amis", label: "Amis, jeux et soirées" },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];

const RULES: [ThemeKey, RegExp][] = [
  ["famille", /couple|parent|\bado|enfant|fr[eè]re|soeur|sœur|famille|familial|rendez-vous/i],
  ["orientation", /orientation|reconversion|riasec|choisir (un |son )?m[eé]tier|[eé]tudiant.*(emploi|alternance)|alternance|jeunes? dipl[oô]m|premier emploi|job d.[eé]t[eé]/i],
  ["travail", /coll[eè]gue|[eé]quipe|manag|leadership|t[eé]l[eé]travail|mobilit[eé]|s[eé]minaire|team|b[eé]n[eé]vol|association/i],
  ["recrutement", /recrut|entretien|candidat|cabinet|chasseur|\brh\b|assessment|embauche|cadres?\b|s[eé]lection/i],
  ["comprendre", /big.five|\bdisc\b|mbti|\bpcm\b|mod[eè]le|fiab|r[eé]sultat|rapport|score|barnum|astro|horoscope|motivation|traits|aptitude|mesur|stable|questionnaire|d[eé]sirabilit/i],
];

export function themeOf(article: { title: string; slug: string; category: string }): ThemeKey {
  const text = `${article.title} ${article.slug.replace(/-/g, " ")}`;
  return RULES.find(([, re]) => re.test(text))?.[0] ?? (article.category === "fun" ? "amis" : "comprendre");
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
export const formatArticleDate = (iso: string) => dateFormat.format(new Date(iso));
