import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentStatus } from "@/lib/types";

const ALLOWED_TRANSITIONS: Record<PaymentStatus, ReadonlySet<PaymentStatus>> = {
  created: new Set([
    "pending",
    "under_review",
    "manual_verification_required",
    "paid",
    "expired",
    "failed",
  ]),
  pending: new Set([
    "pending",
    "under_review",
    "manual_verification_required",
    "paid",
    "expired",
    "failed",
  ]),
  under_review: new Set([
    "under_review",
    "manual_verification_required",
    "paid",
    "failed",
  ]),
  manual_verification_required: new Set([
    "manual_verification_required",
    "paid",
    "failed",
  ]),
  paid: new Set(["paid"]), // Terminal verified state — stale events never reverse paid
  expired: new Set(["expired", "under_review", "manual_verification_required", "paid"]),
  failed: new Set(["failed"]),
};

export function canTransitionPaymentStatus(
  from: PaymentStatus,
  to: PaymentStatus
): boolean {
  return ALLOWED_TRANSITIONS[from]?.has(to) ?? false;
}

export async function recordPaymentAudit(
  supabaseAdmin: SupabaseClient,
  params: {
    paymentOrderId?: string | null;
    paymentReference?: string;
    actorUserId?: string | null;
    actorRole?: string;
    action: string;
    oldStatus?: string;
    newStatus?: string;
    reason?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const { error } = await supabaseAdmin.from("payment_audit_logs").insert({
    payment_order_id: params.paymentOrderId ?? null,
    payment_reference: params.paymentReference ?? "",
    actor_user_id: params.actorUserId ?? null,
    actor_role: params.actorRole ?? "SYSTEM",
    action: params.action,
    old_status: params.oldStatus ?? "",
    new_status: params.newStatus ?? "",
    reason: params.reason ?? "",
    metadata: params.metadata ?? {},
  });

  if (error) {
    console.error("[payment-audit] insert_failed", {
      action: params.action,
      code: error.code,
    });
  }
}

export async function createPaymentAlert(
  supabaseAdmin: SupabaseClient,
  params: {
    alertKey: string;
    severity: "INFO" | "WARNING" | "CRITICAL";
    title: string;
    description: string;
    paymentOrderId?: string | null;
    paymentReference?: string;
  }
): Promise<void> {
  const { error } = await supabaseAdmin.from("payment_alerts").upsert(
    {
      alert_key: params.alertKey,
      severity: params.severity,
      title: params.title,
      description: params.description,
      payment_order_id: params.paymentOrderId ?? null,
      payment_reference: params.paymentReference ?? "",
      status: "OPEN",
    },
    { onConflict: "alert_key", ignoreDuplicates: true }
  );

  if (error) {
    console.error("[payment-alert] upsert_failed", { code: error.code });
  }
}

/**
 * Maps gateway status + verified_by + manual review lock into Sigma's authoritative state.
 * Never marks an unverified generic UTR claim as paid when PAYMENT_REQUIRE_MANUAL_REVIEW=true.
 */
export function resolveAuthoritativePaymentState(params: {
  gatewayStatus: string;
  verifiedBy: string | null;
  manualReviewRequired: boolean;
}): {
  status: PaymentStatus;
  verificationType: "PENDING" | "AUTOMATIC_PG" | "MANUAL_BANK_VERIFIED" | "REJECTED";
} {
  const st = params.gatewayStatus.toLowerCase();
  const vb = (params.verifiedBy || "").toLowerCase();

  if (st === "expired") {
    return { status: "expired", verificationType: "PENDING" };
  }
  if (st === "failed") {
    return { status: "failed", verificationType: "REJECTED" };
  }
  if (st === "under_review" || st === "review") {
    return {
      status: "manual_verification_required",
      verificationType: "PENDING",
    };
  }
  if (st === "paid" || st === "success") {
    const isAuthoritativePg =
      vb === "paytm_pg" || vb === "phonepe_pg" || vb === "paytm_business";
    if (!params.manualReviewRequired || isAuthoritativePg) {
      return { status: "paid", verificationType: "AUTOMATIC_PG" };
    }
    return {
      status: "manual_verification_required",
      verificationType: "PENDING",
    };
  }
  return { status: "pending", verificationType: "PENDING" };
}
