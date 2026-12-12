import { formatPrice } from "@/lib/types";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Attempt, ResultProfile, Test } from "@/lib/types";
import { ResultView } from "./result-view";
import { OrientationNext } from "./orientation-next";
import { ReminderOptIn } from "@/components/reminder-optin";
import { SavePendingReport, ClearPendingReport } from "@/components/pending-report";
import { SavePaidReport } from "@/components/paid-report";
import { OrientationGate } from "./orientation-gate";
import { PcmExtract } from "./pcm-extract";
import { DuoJoin, DuoShare } from "@/components/duo";
import { duoToken } from "@/lib/duo";
import { DUO_PRICE_CENTS } from "@/lib/pricing";
import { UpsellSection, NEXT_TEST_HOOKS, type NextTest } from "./upsell-section";
import { TeaserResult, type TeaserData } from "./teaser-result";
import type { scoreBipolarPairs } from "@/lib/assessments/scoring";
import { getTestThemeStyle } from "@/lib/test-theme";
import { DownloadPdfButton } from "@/components/download-pdf-button";
import { PaidLockedResult, type PartialTeaser } from "./paid-locked-result";
import { getTestAccess } from "@/lib/access";
import { isAdmin } from "@/lib/admin";
import { GROUP_TEST_SLUGS } from "@/lib/groups";
import { GroupCard } from "@/components/group-card";
import { ShareResultCard } from "@/components/share-result-card";
import { SITE_NAME } from "@/lib/site";
import { AnimalIllustration } from "@/components/animal-illustration";
import { ProfiliaMark } from "@/components/profilia-mark";
import type {
  scoreDisc,
  scorePcm,
  scoreCareerBalance,
  scoreSosie,
  scoreOrientation,
  scoreLikertScale,
  scoreForcedChoicePair,
  scoreForcedChoiceQuad,
  scoreSituationalJudgment,
  scoreLogicMcq,
} from "@/lib/assessments/scoring";
import type { TestFormat } from "@/lib/types";

// Personal result pages: never indexed, never shared publicly.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Strips a bipolar_pairs result down to only what the locked teaser is
// allowed to show: the headline trait (the deliberate free hook) and the
// dimension *names*, never the real per-dimension scores/tendency/prose —
// those must stay server-side until the attempt is actually unlocked, since
// anything sent to the client (even under a CSS blur) is readable from the
// page source.
function redactBipolarResult(
  result: ReturnType<typeof scoreBipolarPairs>
): TeaserData {
  return {
    mainProfile: result.mainProfile,
    dimensions: result.dimensionResults.map((d) => ({ key: d.key, name: d.name })),
  };
}

// Same idea as redactBipolarResult, generalized to every other rich format:
// pull out ONE real, safe fact (a dominant style/type/trait *name*, never a
// score or percentage) plus the plain dimension names the full report
// covers, for the locked PaidLockedResult screen. adhd_screener is
// deliberately excluded — even a positive/negative hint here would give
// away the one thing paying for the report is meant to reveal.
// Free hook for scored tests: the name of the best area, never its score.
function strongestPoint(dimensions: { label: string; scorePercent: number }[]) {
  const best = [...dimensions].sort((a, b) => b.scorePercent - a.scorePercent)[0];
  return best && best.scorePercent > 0 ? { label: "Ton point le plus fort", value: best.label } : null;
}

function buildPartialTeaser(format: TestFormat, result: unknown): PartialTeaser {
  switch (format) {
    case "bipolar_pairs": {
      const r = result as ReturnType<typeof scoreBipolarPairs>;
      return {
        headline: r.mainProfile ? { label: "Ton profil principal", value: r.mainProfile.trait } : null,
        dimensionNames: r.dimensionResults.map((d) => d.name),
      };
    }
    case "disc_quad": {
      const r = result as ReturnType<typeof scoreDisc>;
      return {
        headline: r.archetype ? { label: "Ton profil sur la roue des 8 profils DISC", value: r.archetype } : null,
        dimensionNames: r.dimensionResults.map((d) => d.label),
      };
    }
    case "pcm_likert": {
      const r = result as ReturnType<typeof scorePcm>;
      return {
        headline: r.baseType ? { label: "Ta base de personnalité", value: r.baseType.name } : null,
        dimensionNames: r.dimensionResults.map((d) => d.label),
      };
    }
    case "career_balance": {
      const r = result as ReturnType<typeof scoreCareerBalance>;
      return {
        headline: r.profile ? { label: "Ta tendance", value: r.profile.name } : null,
        dimensionNames: r.axisResults.map((a) => a.label),
      };
    }
    case "sosie_v2": {
      const r = result as ReturnType<typeof scoreSosie>;
      const topTrait = [...r.traitResults].sort((a, b) => b.scorePercent - a.scorePercent)[0];
      return {
        headline: topTrait ? { label: "Ton trait le plus marqué", value: topTrait.label } : null,
        dimensionNames: r.traitResults.map((t) => t.label),
      };
    }
    case "orientation_riasec": {
      const r = result as ReturnType<typeof scoreOrientation>;
      const top = r.profileSections[0];
      return {
        headline: top ? { label: "Ta dominante", value: top.label } : null,
        dimensionNames: r.domainResults.map((d) => d.label),
      };
    }
    case "likert_scale": {
      const r = result as ReturnType<typeof scoreLikertScale>;
      return {
        headline: r.dominantProfile ? { label: "Ton profil dominant", value: r.dominantProfile.name } : null,
        dimensionNames: r.dimensionResults.map((d) => d.name),
      };
    }
    case "forced_choice_pair": {
      const r = result as ReturnType<typeof scoreForcedChoicePair>;
      return { headline: null, dimensionNames: r.dimensionResults.map((d) => d.label) };
    }
    case "forced_choice_quad": {
      const r = result as ReturnType<typeof scoreForcedChoiceQuad>;
      return { headline: null, dimensionNames: r.dimensionResults.map((d) => d.label) };
    }
    case "situational_judgment": {
      const r = result as ReturnType<typeof scoreSituationalJudgment>;
      return {
        headline: strongestPoint(r.dimensionResults),
        dimensionNames: r.dimensionResults.map((d) => d.label),
      };
    }
    case "logic_mcq": {
      const r = result as ReturnType<typeof scoreLogicMcq>;
      return {
        headline: strongestPoint(r.dimensionResults),
        dimensionNames: r.dimensionResults.map((d) => d.label),
      };
    }
    default:
      return { headline: null, dimensionNames: [] };
  }
}

export default async function ResultPage(
  props: PageProps<"/tests/[slug]/result/[attemptId]">
) {
  const { slug, attemptId } = await props.params;
  const searchParams = await props.searchParams;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const admin = isAdmin(userData.user?.email);

  // RLS only lets this query through for a row the caller owns (auth.uid()
  // = user_id) — there is deliberately no public SELECT policy for guest
  // (user_id null) rows, since that would let anyone enumerate every free
  // test taker's email/answers/result, not just the one whose URL they
  // hold. A guest attempt is instead fetched below via the admin client,
  // scoped to this exact id from the URL — never a public listing. An admin
  // account additionally gets a final fallback that fetches ANY attempt by
  // id regardless of owner, for the /admin/results "voir le résultat" link.
  const { data: ownedAttempt } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", attemptId)
    .maybeSingle<Attempt>();

  let attempt = ownedAttempt;
  if (!attempt) {
    const { data: guestAttempt } = await createAdminClient()
      .from("attempts")
      .select("*")
      .eq("id", attemptId)
      .is("user_id", null)
      .maybeSingle<Attempt>();
    attempt = guestAttempt;
  }
  if (!attempt && admin) {
    const { data: anyAttempt } = await createAdminClient()
      .from("attempts")
      .select("*")
      .eq("id", attemptId)
      .maybeSingle<Attempt>();
    attempt = anyAttempt;
  }

  if (!attempt) {
    notFound();
  }

  // Always the actual test-taker's name/email, never the viewer's — matters
  // when an admin is looking at someone else's attempt. Admin client since
  // a regular visitor's own RLS-readable profile already matches this id
  // when it's their own attempt, so this is never less correct than before.
  let candidateName = attempt.guest_email ?? "";
  if (attempt.user_id) {
    const { data: profile } = await createAdminClient()
      .from("profiles")
      .select("full_name, email")
      .eq("id", attempt.user_id)
      .maybeSingle<{ full_name: string | null; email: string | null }>();
    candidateName = profile?.full_name?.trim() || profile?.email || "";
  }

  const { data: test } = await supabase
    .from("tests")
    .select("id, format, title, language, price_cents, currency, included_in_subscription")
    .eq("id", attempt.test_id)
    .single<
      Pick<
        Test,
        | "id"
        | "format"
        | "title"
        | "language"
        | "price_cents"
        | "currency"
        | "included_in_subscription"
      >
    >();

  // Admin client: this attempt (and its result_profile_id) was already
  // confirmed to belong to this caller above, so fetching the one profile
  // row it points to is safe even before purchase — RLS would otherwise
  // block it for an unpurchased single_choice test, same gap as
  // question_options in submitAttempt. What's actually shown to the client
  // (title only vs. title+description) is still decided below by isLocked.
  let resultProfile: ResultProfile | null = null;
  if (attempt.result_profile_id) {
    const { data } = await createAdminClient()
      .from("result_profiles")
      .select("*")
      .eq("id", attempt.result_profile_id)
      .maybeSingle<ResultProfile>();
    resultProfile = data;
  }

  const isRichFormat = test && test.format !== "single_choice";
  const isFreeTest = test?.price_cents === 0;

  // A guest attempt on the fully free test is unlocked by a one-off micro-
  // payment tied to that exact attempt (attempts.unlocked, flipped by the
  // Stripe webhook — see submitFreeAttempt). Every other, paid test never
  // gates the questions, only the result: access is the buyer's normal
  // test/subscription access, re-checked live on every load, so paying
  // *after* answering unlocks this same page automatically on return.
  const access =
    !isFreeTest && test
      ? await getTestAccess(test.id, test.price_cents, test.included_in_subscription)
      : null;

  // Admins always see the full, unlocked report — that's the whole point
  // of /admin/results linking here.
  const isGuestAttempt = attempt.user_id === null;
  // Boussole of a signed-in subscriber: the full list is part of the
  // subscription, checked live.
  const isOrientation = test?.format === "orientation_riasec";
  let subscriberAccess = false;
  if (isOrientation && !attempt.unlocked && attempt.user_id && attempt.user_id === userData.user?.id) {
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", attempt.user_id)
      .in("status", ["active", "trialing"])
      .limit(1);
    subscriberAccess = !!sub?.length;
  }
  const isLocked = admin
    ? false
    : isFreeTest || isGuestAttempt
      ? !attempt.unlocked && !subscriberAccess
      : !(access?.hasAccess ?? false);
  const pendingUnlock =
    isLocked && (searchParams.unlock === "success" || searchParams.checkout === "success");

  const viewingAsAdmin = admin && attempt.user_id !== userData.user?.id;

  // A locked Boussole is a partial report, not a teaser: everything shows,
  // except that only 5 jobs per audience ever leave the server.
  const partialJobs = isOrientation && isLocked;
  const orientationFull = isOrientation ? (attempt.result as ReturnType<typeof scoreOrientation>) : null;
  const shownResult =
    partialJobs && orientationFull
      ? { ...orientationFull, jobsLyc: orientationFull.jobsLyc.slice(0, 5), jobsAdu: orientationFull.jobsAdu.slice(0, 5) }
      : attempt.result;

  const boughtAlone = Boolean((attempt.result as { _paid?: unknown } | null)?._paid) || test?.format === "bipolar_pairs";
  // Guest who has paid for this very report: keep its link on this device.
  const isPaidGuestReport =
    isGuestAttempt &&
    !viewingAsAdmin &&
    (pendingUnlock || (!isLocked && (!isFreeTest || boughtAlone)));
  const shortTitle = test?.title.split(/ [—:(]/)[0] ?? "";
  const pcmBase =
    test?.format === "pcm_likert" && isLocked ? (attempt.result as ReturnType<typeof scorePcm>).baseType : null;

  // "Ta prochaine étape" under a free test's result: free tests first (a
  // zero-friction next step), then the best complements, never the test
  // just taken.
  let nextTests: NextTest[] = [];
  if (test?.price_cents === 0 && !isLocked) {
    // pcm first: it is the paid test that actually sold (2026-11-24).
    const order = (slug === "orientation"
      ? ["disc", "animal-totem", "type-cognitif-16"]
      : ["pcm", "orientation", "disc", "animal-totem", "type-cognitif-16"]
    ).filter((x) => x !== slug);
    const { data: rows } = await createAdminClient()
      .from("tests")
      .select("slug, title, price_cents")
      .in("slug", order)
      .eq("is_active", true);
    nextTests = order
      .map((x) => rows?.find((r) => r.slug === x))
      .filter((r): r is { slug: string; title: string; price_cents: number } => !!r)
      .slice(0, 3)
      .map((r) => ({ slug: r.slug, title: r.title, priceCents: r.price_cents, hook: NEXT_TEST_HOOKS[r.slug] ?? "" }));
  }

  // "Compare with friends" only appears once the schema for it exists
  // (supabase/schema.sql, comparison_groups) and for allow-listed tests.
  const canShareResult = !isLocked && !viewingAsAdmin && GROUP_TEST_SLUGS.has(slug);
  const showGroupCard =
    canShareResult &&
    !(await createAdminClient().from("comparison_groups").select("id").limit(1)).error;

  // Pack offer: other paid tests the logged-in buyer does not own yet.
  let packOptions: { slug: string; title: string }[] = [];
  if (isLocked && !isFreeTest && !isGuestAttempt && test?.price_cents === 199 && userData.user && !viewingAsAdmin) {
    const adm = createAdminClient();
    const [{ data: cands }, { data: mine }] = await Promise.all([
      adm.from("tests").select("id, slug, title").eq("is_active", true).eq("price_cents", 199).neq("slug", slug).eq("language", test.language).order("title"),
      adm.from("purchases").select("test_id").eq("user_id", userData.user.id).eq("status", "paid"),
    ]);
    const owned = new Set((mine ?? []).map((m) => m.test_id));
    packOptions = (cands ?? [])
      .filter((c) => !owned.has(c.id))
      .map((c) => ({ slug: c.slug, title: c.title.split(/ [—:(]/)[0].slice(0, 60) }));
  }

  // Guest on a free test who left an email without ticking the opt-in: offer
  // it again here, at the moment they are looking at their result.
  let showReminderOptIn = false;
  if (isGuestAttempt && isFreeTest && (!isLocked || partialJobs) && !viewingAsAdmin) {
    const { data: lead } = await createAdminClient()
      .from("marketing_leads")
      .select("consent")
      .eq("attempt_id", attemptId)
      .maybeSingle();
    showReminderOptIn = !!lead && lead.consent === false;
  }

  return (
    <div
      className="sky-gradient mx-auto max-w-2xl px-6 py-16"
      style={getTestThemeStyle(slug)}
    >
      {viewingAsAdmin && (
        <div className="mb-6 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-center text-xs font-medium text-primary print:hidden">
          Vue admin — résultat de {candidateName || "cette personne"}
        </div>
      )}

      {test?.format === "pcm_likert" && !viewingAsAdmin && <DuoJoin attemptId={attemptId} />}

      <div className="print-report-header">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-6">
          <span className="flex items-center gap-2 text-base font-semibold tracking-tight text-primary">
            <ProfiliaMark size={18} className="shrink-0" />
            {SITE_NAME}
          </span>
          <span className="text-right text-[11px] leading-tight text-muted-foreground">
            <span className="block font-medium text-foreground">
              {test?.title ?? "Rapport de personnalité"}
            </span>
            <span className="block">
              {candidateName ? `${candidateName} · ` : ""}
              {new Date().toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
          </span>
        </div>
      </div>

      <div className="print-report-footer">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-6 text-[10px] text-muted-foreground">
          <span>
            {SITE_NAME}, Rapport confidentiel, à usage strictement personnel.
          </span>
          <span>
            Page <span className="print-page-number" />
          </span>
        </div>
      </div>

      {!isLocked && isPaidGuestReport && (
        <div className="mb-6 rounded-xl border border-primary/30 bg-card p-4 text-sm print:hidden">
          <p className="font-medium">Garde ton rapport</p>
          <p className="mt-1 text-muted">
            Enregistre cette page (ajoute-la à tes favoris) ou télécharge le PDF.{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              Crée un compte gratuit
            </Link>{" "}
            pour retrouver tes résultats sur tous tes appareils.
          </p>
        </div>
      )}

      {!isLocked && (
        <div className="mb-6 flex justify-end print:hidden">
          <DownloadPdfButton />
        </div>
      )}

      <div className="text-center">
        <p className="text-sm font-medium text-foreground/70">
          {test?.title ?? "Ton résultat"}
        </p>
        {!isRichFormat && !isLocked && (
          <>
            {resultProfile ? (
              <>
                {slug === "animal-totem" && (
                  <div className="mx-auto mt-4 h-40 w-40 overflow-hidden rounded-full shadow-lg">
                    <AnimalIllustration animal={resultProfile.trait_key} className="h-full w-full" />
                  </div>
                )}
                <h1 className="mt-4 text-3xl font-semibold tracking-tight">
                  {resultProfile.title}
                </h1>
                <p className="mt-4 text-muted">{resultProfile.description}</p>
              </>
            ) : (
              <h1 className="mt-2 text-3xl font-semibold tracking-tight">
                Résultat non disponible
              </h1>
            )}
          </>
        )}
      </div>

      {!isRichFormat && test && isLocked && (
        <div className="mt-6">
          <PaidLockedResult
            testSlug={slug}
            attemptId={attemptId}
            testTitle={test.title}
            priceCents={test.price_cents}
            currency={test.currency}
            includedInSubscription={test.included_in_subscription}
            pendingUnlock={pendingUnlock}
            guest={isGuestAttempt}
            packOptions={packOptions}
            teaser={{
              headline: resultProfile ? { label: "Ton résultat", value: resultProfile.title } : null,
              dimensionNames: [],
            }}
            visual={
              slug === "animal-totem" && resultProfile ? (
                <AnimalIllustration animal={resultProfile.trait_key} className="aspect-[2/1] w-full" />
              ) : undefined
            }
          />
        </div>
      )}

      {isRichFormat && test && isLocked && isFreeTest && !partialJobs && (
        <div className="mt-6">
          <TeaserResult
            result={redactBipolarResult(
              attempt.result as ReturnType<typeof scoreBipolarPairs>
            )}
            testSlug={slug}
            attemptId={attemptId}
            pendingUnlock={pendingUnlock}
            testTitle={test.title}
          />
        </div>
      )}

      {isRichFormat && test && isLocked && !isFreeTest && (
        <div className="mt-6">
          <PaidLockedResult
            testSlug={slug}
            attemptId={attemptId}
            testTitle={test.title}
            priceCents={test.price_cents}
            currency={test.currency}
            includedInSubscription={test.included_in_subscription}
            pendingUnlock={pendingUnlock}
            guest={isGuestAttempt}
            packOptions={packOptions}
            teaser={buildPartialTeaser(test.format, attempt.result)}
            extract={
              pcmBase ? (
                <PcmExtract
                  price={formatPrice(test.price_cents, test.currency)}
                  data={{
                    name: pcmBase.name,
                    citation: pcmBase.citation,
                    perception: pcmBase.perception,
                    talents: pcmBase.talents,
                  }}
                />
              ) : undefined
            }
          />
        </div>
      )}

      {isGuestAttempt && (!isFreeTest || isOrientation) && test && !viewingAsAdmin &&
        (isLocked ? (
          !pendingUnlock && <SavePendingReport path={`/tests/${slug}/result/${attemptId}`} title={shortTitle} />
        ) : (
          !isFreeTest && <ClearPendingReport />
        ))}
      {isPaidGuestReport && <SavePaidReport path={`/tests/${slug}/result/${attemptId}`} title={shortTitle} />}

      {partialJobs && !viewingAsAdmin && (
        <a
          href="#liste-complete"
          className="mt-6 block rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-center text-sm font-medium text-primary print:hidden"
        >
          Ton profil et tes 5 premiers métiers sont offerts. La liste complète et le PDF : 1,99&nbsp;€ ↓
        </a>
      )}

      {slug === "orientation" && test && !isLocked && !viewingAsAdmin && (
        <a
          href="#suite"
          className="mt-6 block rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-center text-sm font-medium text-primary print:hidden"
        >
          Voir les 2 rapports qui complètent ta Boussole, 1,99&nbsp;€ chacun ↓
        </a>
      )}

      {showReminderOptIn && (
        <div className="mt-6">
          <ReminderOptIn attemptId={attemptId} />
        </div>
      )}

      {isRichFormat && test && (!isLocked || partialJobs) && (
        <div className="mt-6">
          <ResultView
            format={test.format}
            result={shownResult}
            language={test.language}
            testSlug={slug}
            jobsGate={
              partialJobs && orientationFull ? (
                <OrientationGate
                  testSlug={slug}
                  attemptId={attemptId}
                  total={orientationFull.jobsLyc.length}
                  pendingUnlock={pendingUnlock}
                />
              ) : undefined
            }
          />
        </div>
      )}

      {slug === "orientation" && test && !isLocked && !viewingAsAdmin && <OrientationNext />}

      {test?.format === "pcm_likert" && !viewingAsAdmin && (
        <div className="mt-6 rounded-2xl border border-card-border bg-card p-6 text-center print:hidden">
          <p className="text-base font-semibold">Et avec quelqu&apos;un que tu connais ?</p>
          <p className="mt-2 text-sm text-foreground/80">
            Envoie ce lien à ton couple, un ami ou un collègue. Après son test, vous voyez vos deux bases et ce qui vous
            rapproche. Le rapport à deux complet est à {formatPrice(DUO_PRICE_CENTS, "eur")}.
          </p>
          <div className="mt-4">
            <DuoShare path={`/duo/${duoToken(attemptId)}`} label="Inviter quelqu'un" text="Fais ce test, on compare nos façons de fonctionner :" />
          </div>
        </div>
      )}

      {canShareResult && test && (
        <ShareResultCard attemptId={attemptId} testSlug={slug} testTitle={test.title} />
      )}
      {showGroupCard && <GroupCard attemptId={attemptId} testSlug={slug} />}

      {test?.price_cents === 0 && !isLocked && (
        <div className="print:hidden">
          <UpsellSection
            suggestions={nextTests}
            isGuest={!userData.user}
            currentPath={`/tests/${slug}/result/${attemptId}`}
          />
        </div>
      )}

      <div className="mt-10 flex justify-center gap-4 print:hidden">
        <Link
          href="/tests"
          className="rounded-full border border-card-border px-6 py-2.5 text-sm font-medium transition hover:border-primary/40"
        >
          Voir d&apos;autres tests
        </Link>
        {userData.user ? (
          <Link
            href="/account"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
          >
            Mon compte
          </Link>
        ) : (
          <Link
            href="/signup"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition hover:opacity-90"
          >
            Créer un compte
          </Link>
        )}
      </div>
    </div>
  );
}
