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

/**
 * Computes environment-isolated financial metrics using integer paise.
 * Only verified (`paid`) transactions count toward collected revenue.
 */
export function computeEnvironmentMetrics(
  orders: Array<{
    payment_environment: "live" | "sandbox";
    payment_status: PaymentStatus;
    amount_paise: number;
  }>,
  environment: "live" | "sandbox"
): {
  totalAttempts: number;
  verifiedCount: number;
  collectedPaise: number;
  pendingCount: number;
  underReviewCount: number;
  failedCount: number;
  expiredCount: number;
} {
  const scoped = orders.filter((o) => o.payment_environment === environment);
  let verifiedCount = 0;
  let collectedPaise = 0;
  let pendingCount = 0;
  let underReviewCount = 0;
  let failedCount = 0;
  let expiredCount = 0;

  for (const o of scoped) {
    if (o.payment_status === "paid") {
      verifiedCount += 1;
      collectedPaise += Math.trunc(o.amount_paise);
    } else if (o.payment_status === "created" || o.payment_status === "pending") {
      pendingCount += 1;
    } else if (
      o.payment_status === "under_review" ||
      o.payment_status === "manual_verification_required"
    ) {
      underReviewCount += 1;
    } else if (o.payment_status === "failed") {
      failedCount += 1;
    } else if (o.payment_status === "expired") {
      expiredCount += 1;
    }
  }

  return {
    totalAttempts: scoped.length,
    verifiedCount,
    collectedPaise,
    pendingCount,
    underReviewCount,
    failedCount,
    expiredCount,
  };
}
