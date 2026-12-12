import type { PcmKey } from "@/lib/assessments/types";

// « Le rapport à deux »: what two bases share, where they clash and one rule
// for the pair. Written from the type descriptions of the « Six façons » test.
export type PairContent = { bond: string; clash: string; rule: string };

const PAIRS: Record<string, PairContent> = {
  "emp+emp": {
    bond: "Vous sentez l'ambiance avant qu'un mot soit dit, et vous savez vous consoler. Chez vous, la chaleur va de soi.",
    clash: "Chacun devine au lieu de demander, puis se vexe de ne pas avoir été deviné. À force de vouloir faire plaisir, plus personne ne dit ce qu'il veut.",
    rule: "Une fois par semaine, chacun dit une envie à voix haute, sans « comme tu veux ».",
  },
  "emp+tra": {
    bond: "L'une des deux façons prend soin des gens, l'autre prend soin des choses. Ensemble, on se sent attendu et rien n'est oublié.",
    clash: "Quand l'Empathique raconte sa journée, le Travaillomane propose une solution. L'un voulait être écouté, l'autre croit avoir aidé.",
    rule: "Avant de répondre, demander : « tu veux que je t'écoute ou que je t'aide à régler ça ? »",
  },
  "emp+per": {
    bond: "Vous êtes d'une grande loyauté. Vous tenez à vos proches et vous ne les lâchez pas quand c'est difficile.",
    clash: "Le Persévérant donne un avis tranché, l'Empathique l'entend comme un reproche sur sa personne et se ferme ou s'excuse.",
    rule: "Commencer par le lien (« je tiens à toi ») avant de donner son avis, et dire que l'avis porte sur l'idée.",
  },
  "emp+rev": {
    bond: "Vous savez être ensemble sans bruit. Une présence douce, sans obligation de remplir les silences.",
    clash: "Le Rêveur se retire pour souffler, l'Empathique croit à un désamour et insiste. Plus l'un insiste, plus l'autre s'éloigne.",
    rule: "Celui qui se retire dit quand il revient : « je prends une heure, ce n'est pas contre toi ».",
  },
  "emp+reb": {
    bond: "Vous mettez de la vie et de la douceur dans la maison : l'un fait rire, l'autre réchauffe.",
    clash: "La blague du Rebelle tombe au moment où l'Empathique avait besoin de tendresse, et elle est prise au premier degré.",
    rule: "Un mot convenu, « là j'ai besoin de doux », suspend les vannes dix minutes.",
  },
  "emp+pro": {
    bond: "L'un ose et entraîne, l'autre veille sur les gens. Avec vous il se passe des choses, et personne n'est laissé derrière.",
    clash: "Le Promoteur va droit au but et paraît sec. L'Empathique cherche des signes d'affection qui ne viennent pas sous la forme attendue.",
    rule: "Le Promoteur ajoute une phrase chaleureuse avant l'action, l'Empathique dit les choses directement, sans sous-entendu.",
  },
  "tra+tra": {
    bond: "Vous vous comprenez vite : on prévoit, on tient parole, on va au bout. Les projets à deux avancent.",
    clash: "Deux méthodes différentes pour le même rangement, et chacun refait derrière l'autre. La vie devient une liste de tâches.",
    rule: "Se répartir des domaines entiers et ne pas corriger chez l'autre. Et prévoir un moment sans objectif.",
  },
  "tra+per": {
    bond: "Sérieux, fiabilité, goût du travail bien fait. Vous pouvez compter l'un sur l'autre les yeux fermés.",
    clash: "Le Travaillomane discute les faits, le Persévérant défend des valeurs. On argumente longtemps sans parler de la même chose.",
    rule: "Préciser d'abord le sujet : « on parle de ce qui est efficace ou de ce qui est juste ? »",
  },
  "tra+rev": {
    bond: "Le calme vous va à tous les deux. L'un structure, l'autre imagine, sans agitation inutile.",
    clash: "Le Travaillomane veut une date et une décision, le Rêveur a besoin de laisser décanter. L'attente passe pour de la négligence.",
    rule: "Donner une demande claire et un délai : « peux-tu me répondre jeudi ? », puis ne pas relancer avant.",
  },
  "tra+reb": {
    bond: "Vous vous complétez fort : l'un évite les catastrophes, l'autre évite l'ennui.",
    clash: "Le planning contre l'envie du moment. Le Rebelle se sent surveillé, le Travaillomane a l'impression de porter seul la maison.",
    rule: "Des tâches courtes et choisies, avec une échéance, et un temps de jeu protégé qui n'est pas négociable.",
  },
  "tra+pro": {
    bond: "Vous faites une équipe redoutable : l'un saisit l'occasion, l'autre la rend solide.",
    clash: "« On y va » contre « on vérifie d'abord ». L'un trouve l'autre lent, l'autre trouve l'un imprudent.",
    rule: "Fixer un temps de vérification court, avec une heure de décision. Après, on fonce.",
  },
  "per+per": {
    bond: "Vous partagez le goût de ce qui compte vraiment, et une fidélité à toute épreuve.",
    clash: "Sur un désaccord de fond, personne ne recule. La discussion tourne au procès.",
    rule: "Reformuler la position de l'autre à sa satisfaction avant de donner la sienne.",
  },
  "per+rev": {
    bond: "Vous aimez la profondeur et les conversations qui durent. L'un apporte la conviction, l'autre le recul.",
    clash: "Le Persévérant attend une prise de position, le Rêveur se tait. Le silence est lu comme un désintérêt.",
    rule: "Poser une seule question précise et laisser le temps de répondre, même jusqu'au lendemain.",
  },
  "per+reb": {
    bond: "Vous dites tous les deux ce que les autres taisent, l'un avec sérieux, l'autre en riant.",
    clash: "La plaisanterie passe pour un manque de respect, la conviction pour une leçon de morale.",
    rule: "Annoncer le registre : « là c'est sérieux pour moi », et laisser ensuite une porte à l'humour.",
  },
  "per+pro": {
    bond: "Du courage à revendre. Quand vous voulez la même chose, peu de gens vous arrêtent.",
    clash: "Le Promoteur contourne la règle pour avancer, le Persévérant y voit une question de confiance.",
    rule: "Se mettre d'accord à l'avance sur les deux ou trois points non négociables. Le reste se fait librement.",
  },
  "rev+rev": {
    bond: "Vous respectez la solitude de l'autre sans vous justifier. La paix est votre terrain commun.",
    clash: "Personne ne lance, personne ne relance. Les sujets qui fâchent restent en suspens pendant des mois.",
    rule: "Un rendez-vous fixe chaque semaine pour décider ce qui attend, un sujet à la fois.",
  },
  "rev+reb": {
    bond: "Vous avez deux imaginations libres, qui ne demandent pas à l'autre d'être raisonnable.",
    clash: "Le Rebelle veut du contact tout de suite, le Rêveur veut du calme. L'un se sent rejeté, l'autre envahi.",
    rule: "Alterner clairement : un moment à fond ensemble, puis un moment chacun de son côté, annoncé.",
  },
  "rev+pro": {
    bond: "L'un voit loin en silence, l'autre passe à l'acte. Une idée qui resterait en l'air trouve des jambes.",
    clash: "Le Promoteur presse, le Rêveur se met en veille. Plus on pousse, moins ça bouge.",
    rule: "Demander une chose à la fois, clairement, avec un moment de réflexion avant de répondre.",
  },
  "reb+reb": {
    bond: "Vous riez des mêmes choses et vous inventez sans cesse. On ne s'ennuie pas.",
    clash: "Quand ça grince, chacun renvoie la faute à l'autre et la dispute s'enroule sur elle-même.",
    rule: "Quand ça tourne en boucle, faire une pause et reprendre par « moi, ma part, c'est... ».",
  },
  "reb+pro": {
    bond: "De l'énergie, du jeu, de l'imprévu. Vos week-ends se décident le jeudi soir.",
    clash: "Personne ne tient les freins. Puis vient la facture, et la recherche d'un coupable.",
    rule: "Fixer une limite commune avant de partir (argent, temps) et s'y tenir tous les deux.",
  },
  "pro+pro": {
    bond: "Vous osez ensemble et vous vous admirez quand l'autre réussit un coup.",
    clash: "Deux pilotes pour un seul volant. La discussion devient une compétition.",
    rule: "Chacun son terrain de décision, et un défi commun contre l'extérieur plutôt qu'entre vous.",
  },
};

export const TALK: Record<PcmKey, { say: string; avoid: string }> = {
  emp: { say: "« Je suis content de t'avoir. Comment tu te sens ? »", avoid: "Les remarques sèches et les critiques lancées en passant." },
  tra: { say: "« J'ai vu le travail que tu as fait. On regarde ça mardi à 19 h ? »", avoid: "Le flou, les retards sans prévenir et « on verra bien »." },
  per: { say: "« Ton avis compte pour moi. Qu'est-ce qui te paraît juste ici ? »", avoid: "« Tu exagères » et les engagements qu'on ne tient pas." },
  rev: { say: "« J'aimerais que tu fasses ceci. Prends le temps, on en reparle ce soir. »", avoid: "Les sous-entendus et dix questions à la fois." },
  reb: { say: "« Allez, on s'y met ensemble et on rigole après ? »", avoid: "Le ton de professeur et les longues listes d'obligations." },
  pro: { say: "« J'ai un défi pour toi. Voilà l'objectif, à toi de jouer. »", avoid: "Les longs discours et les reproches détaillés sur le passé." },
};

const ORDER: PcmKey[] = ["emp", "tra", "per", "rev", "reb", "pro"];

export function pairContent(a: PcmKey, b: PcmKey): PairContent {
  const [x, y] = [a, b].sort((p, q) => ORDER.indexOf(p) - ORDER.indexOf(q));
  return PAIRS[`${x}+${y}`];
}
