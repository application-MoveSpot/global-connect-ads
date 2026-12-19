import { createFileRoute } from "@tanstack/react-router";
import { verifyCinetPayTransaction } from "@/lib/payments/cinetpay.server";
import { captureServerException } from "@/lib/sentry.server";

export const Route = createFileRoute("/api/public/cinetpay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        let body: Record<string, string>;
        try {
          body = await request.json();
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const transactionId = body.cpm_trans_id as string | undefined;
        if (!transactionId) {
          return new Response("Missing cpm_trans_id", { status: 400 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Only transactions created by our own checkout are ever looked up at the
        // provider: an unknown identifier stops here, before any outbound call.
        const { data: intent } = await supabaseAdmin
          .from("cinetpay_topup_intents")
          .select("user_id, amount_xof")
          .eq("transaction_id", transactionId)
          .maybeSingle();
        if (!intent) {
          return new Response("Unknown transaction", { status: 404 });
        }

        // Idempotency: check if already processed
        const idempotencyKey = `cinetpay:${transactionId}`;
        const { data: existing } = await supabaseAdmin
          .from("wallet_transactions")
          .select("id")
          .eq("stripe_payment_intent_id", idempotencyKey)
          .maybeSingle();
        if (existing) {
          return Response.json({ received: true, duplicate: true });
        }

        try {
          const tx = await verifyCinetPayTransaction(transactionId);

          if (tx.status !== "ACCEPTED") {
            // Payment not completed — acknowledge without crediting
            return Response.json({ received: true, status: tx.status });
          }

          // Parse custom data set at checkout creation
          const customData = tx.customData ? JSON.parse(tx.customData) : null;
          const userId: string | undefined = customData?.user_id;
          // amount_eur_cents is stored at checkout (XOF converted to EUR cents at 655.957 XOF/EUR).
          // Fallback to XOF-based conversion for transactions created before this field existed.
          const amountXof: number | undefined = customData?.amount_xof;
          const amountEurCents: number =
            customData?.amount_eur_cents ??
            (amountXof ? Math.round((amountXof / 655.957) * 100) : undefined);

          if (!userId || !amountEurCents) {
            return new Response("Missing user_id or amount in metadata", { status: 422 });
          }

          // The credited account and the charged amount are the ones recorded at checkout.
          if (userId !== intent.user_id || tx.amount !== intent.amount_xof) {
            captureServerException(new Error("CinetPay transaction does not match its checkout"), {
              category: "payment",
              extra: { transactionId },
            });
            return new Response("Transaction mismatch", { status: 422 });
          }

          // Metadata must never credit more than the amount confirmed by CinetPay.
          const verifiedEurCents = Math.round((tx.amount / 655.957) * 100);
          const tolerance = 2; // EUR cents, for rounding differences only.
          if (
            tx.currency.toLowerCase() !== "xof" ||
            !Number.isFinite(tx.amount) ||
            tx.amount <= 0 ||
            !Number.isSafeInteger(verifiedEurCents) ||
            verifiedEurCents <= 0 ||
            !Number.isSafeInteger(amountEurCents) ||
            amountEurCents <= 0 ||
            Math.abs(amountEurCents - verifiedEurCents) > tolerance
          ) {
            captureServerException(
              new Error(`Amount mismatch: credited=${amountEurCents} verified=${verifiedEurCents}`),
              { category: "payment", extra: { transactionId } },
            );
            return new Response("Amount mismatch", { status: 422 });
          }

          // Credit wallet in EUR cents
          const { error: rpcError } = await supabaseAdmin.rpc("apply_wallet_transaction", {
            p_user_id: userId,
            p_kind: "topup",
            p_amount_cents: amountEurCents,
            p_description: "Recharge via Mobile Money (CinetPay)",
            p_stripe_checkout_session_id: undefined,
            p_stripe_payment_intent_id: idempotencyKey,
          });

          if (rpcError) {
            captureServerException(new Error(rpcError.message), {
              category: "payment",
              userId,
              extra: { transactionId },
            });
            return new Response("Wallet credit failed", { status: 500 });
          }

          return Response.json({ received: true });
        } catch (error) {
          captureServerException(error, { category: "payment", extra: { transactionId } });
          return new Response("Handler error", { status: 500 });
        }
      },
    },
  },
});
