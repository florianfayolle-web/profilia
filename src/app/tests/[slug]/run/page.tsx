import { WITHDRAWN_SLUGS_FILTER } from "@/lib/withdrawn";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTestAccess } from "@/lib/access";
import type { Question, Test } from "@/lib/types";
import { Quiz } from "./quiz";
import { AssessmentQuiz } from "./assessment-quiz";
import { getTestThemeStyle } from "@/lib/test-theme";
import { PaidReportNotice } from "@/components/paid-report";

export default async function RunTestPage(
  props: PageProps<"/tests/[slug]/run">
) {
  const { slug } = await props.params;

  const supabase = await createClient();
  const { data: test } = await supabase
    .from("tests")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .not("slug", "in", WITHDRAWN_SLUGS_FILTER)
    .maybeSingle<Test>();

  if (!test) {
    notFound();
  }

  const access = await getTestAccess(
    test.id,
    test.price_cents,
    test.included_in_subscription
  );

  // A fully free test never needs an account: no logged-in visitor gets a
  // lightweight email gate before the result instead, and the intro screen
  // is skipped entirely to keep the funnel as short as possible.
  const isFreeTest = test.price_cents === 0;
  const { data: userData } = await supabase.auth.getUser();
  const needsEmailGate = isFreeTest && !userData.user;

  if (test.format !== "single_choice") {
    // Without full access, test_content is blocked by RLS (it's the paid
    // content) — read it with the admin client instead. Every visitor gets
    // the whole test now: payment only gates the *result*, not the
    // questions, so there is no preview slice to build here anymore.
    const { data: content } = access.hasAccess
      ? await supabase
          .from("test_content")
          .select("definition")
          .eq("test_id", test.id)
          .single()
      : await createAdminClient()
          .from("test_content")
          .select("definition")
          .eq("test_id", test.id)
          .single();

    if (!content) {
      return (
        <div className="mx-auto max-w-2xl px-6 py-16">
          <p>Le contenu de ce test n&apos;est pas encore disponible.</p>
        </div>
      );
    }

    const definition = content.definition;

    return (
      <div
        className="sky-gradient min-h-[calc(100vh-4rem)] px-6 py-12"
        style={getTestThemeStyle(test.slug)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-card-border bg-card p-6 shadow-sm sm:p-8">
          <PaidReportNotice slug={test.slug} className="mb-4" />
          <h1 className="text-xl font-semibold tracking-tight">
            {test.title}
          </h1>
          <AssessmentQuiz
            testSlug={test.slug}
            format={test.format}
            definition={definition}
            language={test.language}
            hasAccess={access.hasAccess}
            needsEmailGate={needsEmailGate}
            autoStart={isFreeTest}
          />
        </div>
      </div>
    );
  }

  const { data: allQuestions } = await (access.hasAccess ? supabase : createAdminClient())
    .from("questions")
    .select("*, question_options(*)")
    .eq("test_id", test.id)
    .order("position", { ascending: true })
    .order("position", { referencedTable: "question_options", ascending: true })
    .returns<Question[]>();

  if (!allQuestions || allQuestions.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <p>Ce test n&apos;a pas encore de questions.</p>
      </div>
    );
  }

  return (
    <div
      className="sky-gradient min-h-[calc(100vh-4rem)] px-6 py-12"
      style={getTestThemeStyle(test.slug)}
    >
      <div className="mx-auto max-w-2xl rounded-2xl border border-card-border bg-card p-6 shadow-sm sm:p-8">
        <PaidReportNotice slug={test.slug} className="mb-4" />
        <h1 className="text-xl font-semibold tracking-tight">{test.title}</h1>
        <Quiz
          testSlug={test.slug}
          questions={allQuestions}
          hasAccess={access.hasAccess}
        />
      </div>
    </div>
  );
}
