import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { duoKey } from "@/lib/duo";
import { createAdminClient } from "@/lib/supabase/admin";

// Three sites share one Stripe account, so this endpoint receives events for
// users/attempts that don't exist in this project's DB. FK (23503) and bad
// uuid (22P02) errors are those foreign events: ack them. Anything else is a
// real failure (outage) that Stripe must retry, or a paid purchase is lost.
function isForeignEventError(error: { code?: string } | null) {
  return error?.code === "23503" || error?.code === "22P02";
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.supabase_user_id;

      if (session.mode === "payment" && session.payment_status === "paid") {
        const testId = session.metadata?.test_id;
        const attemptId = session.metadata?.attempt_id;
        const { duo_a: duoA, duo_b: duoB } = session.metadata ?? {};
        if (duoA && duoB) {
          // Report for two: kept on the inviter's attempt, neither single
          // report is unlocked.
          const { data: row, error: readError } = await supabase
            .from("attempts")
            .select("result")
            .eq("id", duoA)
            .maybeSingle();
          if (readError && !isForeignEventError(readError)) {
            console.error("duo read failed", readError);
            return NextResponse.json({ error: "db" }, { status: 500 });
          }
          if (row) {
            const previous = (row.result ?? {}) as { _duo?: Record<string, unknown> };
            const pairKey = duoKey(duoB);
            const { error } = await supabase
              .from("attempts")
              .update({
                result: {
                  ...previous,
                  _duo: {
                    ...previous._duo,
                    [pairKey]: previous._duo?.[pairKey] ?? {
                      cents: session.amount_total ?? 0,
                      at: new Date(event.created * 1000).toISOString(),
                    },
                  },
                },
              })
              .eq("id", duoA);
            if (error) {
              console.error("duo unlock failed", error);
              return NextResponse.json({ error: "db" }, { status: 500 });
            }
          }
        } else if (userId && testId) {
          const { error } = await supabase.from("purchases").upsert(
            {
              user_id: userId,
              test_id: testId,
              stripe_checkout_session_id: session.id,
              stripe_payment_intent_id:
                typeof session.payment_intent === "string"
                  ? session.payment_intent
                  : session.payment_intent?.id ?? null,
              amount_cents: session.amount_total ?? undefined,
              currency: session.currency ?? undefined,
              status: "paid",
            },
            { onConflict: "user_id,test_id" }
          );
          if (error && !isForeignEventError(error)) {
            console.error("purchases upsert failed", error);
            return NextResponse.json({ error: "db" }, { status: 500 });
          }
          // Pack of two reports: second purchase row, with its share of the price.
          const packTestId = session.metadata?.pack_test_id;
          if (!error && packTestId) {
            const secondCents = Number(session.metadata?.pack_second_cents ?? 0) || 0;
            const intent =
              typeof session.payment_intent === "string"
                ? session.payment_intent
                : session.payment_intent?.id ?? null;
            await supabase.from("purchases").upsert(
              {
                user_id: userId,
                test_id: packTestId,
                stripe_checkout_session_id: session.id,
                stripe_payment_intent_id: intent,
                amount_cents: secondCents,
                currency: session.currency ?? undefined,
                status: "paid",
              },
              { onConflict: "user_id,test_id" }
            );
            // First row carries the rest, so the two add up to what was charged.
            if (session.amount_total != null) {
              await supabase
                .from("purchases")
                .update({ amount_cents: session.amount_total - secondCents })
                .eq("user_id", userId)
                .eq("test_id", testId);
            }
          }
        } else if (attemptId) {
          // Guest micro-payment to unblur a free test's result — no
          // user_id, the attempt's own id is the only key we have.
          const { data: row, error: readError } = await supabase
            .from("attempts")
            .select("result")
            .eq("id", attemptId)
            .maybeSingle();
          if (readError && !isForeignEventError(readError)) {
            console.error("attempt read failed", readError);
            return NextResponse.json({ error: "db" }, { status: 500 });
          }
          // These sales have no `purchases` row (it needs a user): the amount
          // is kept on the attempt itself, for /admin/stats.
          const previous = (row?.result ?? {}) as Record<string, unknown>;
          const { error } = await supabase
            .from("attempts")
            .update({
              unlocked: true,
              ...(row
                ? {
                    result: {
                      ...previous,
                      _paid: previous._paid ?? {
                        cents: session.amount_total ?? 0,
                        at: new Date(event.created * 1000).toISOString(),
                      },
                    },
                  }
                : {}),
            })
            .eq("id", attemptId);
          if (error && !isForeignEventError(error)) {
            console.error("attempt unlock failed", error);
            return NextResponse.json({ error: "db" }, { status: 500 });
          }
          // Keep the buyer's email (collected by Stripe) on a guest attempt
          // that had none, so the report can be traced back to them.
          const buyerEmail = session.customer_details?.email?.trim().toLowerCase();
          if (buyerEmail) {
            await supabase
              .from("attempts")
              .update({ guest_email: buyerEmail })
              .eq("id", attemptId)
              .is("guest_email", null);
          }
        }
      }
      // Subscription checkouts are handled by the subscription.* events below,
      // which fire right after this one and carry the full subscription state.
      break;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();

      if (profile) {
        const currentPeriodEnd = subscription.items.data[0]?.current_period_end;
        const { error } = await supabase.from("subscriptions").upsert(
          {
            user_id: profile.id,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            status: subscription.status,
            current_period_end: currentPeriodEnd
              ? new Date(currentPeriodEnd * 1000).toISOString()
              : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "stripe_subscription_id" }
        );
        if (error && !isForeignEventError(error)) {
          console.error("subscriptions upsert failed", error);
          return NextResponse.json({ error: "db" }, { status: 500 });
        }
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
