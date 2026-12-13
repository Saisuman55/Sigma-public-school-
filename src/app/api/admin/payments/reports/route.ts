import { NextResponse, type NextRequest } from "next/server";
import { buildSafeCsv } from "@/lib/csv";
import { requireStrictPaymentApi, PAYMENT_ADMIN_ROLES } from "@/lib/payments/admin-auth";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const sp = request.nextUrl.searchParams;
  const environment = sp.get("environment") === "sandbox" ? "sandbox" : "live";
  const status = sp.get("status") || "ALL";
  const from = sp.get("from") || "";
  const to = sp.get("to") || "";

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  let query = supabaseAdmin
    .from("admission_payment_orders")
    .select(
      "payment_reference, gateway_order_id, academic_session, applying_class, amount_paise, currency, payment_environment, payment_method, payment_status, verification_type, utr_reference, paid_at, verified_at, created_at"
    )
    .eq("payment_environment", environment)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (status !== "ALL") {
    query = query.eq("payment_status", status);
  }
  if (from) {
    query = query.gte("created_at", `${from}T00:00:00.000Z`);
  }
  if (to) {
    query = query.lte("created_at", `${to}T23:59:59.999Z`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Failed to generate report." }, { status: 500 });
  }

  const rows = data ?? [];
  const csv = buildSafeCsv(
    [
      "Report Generated",
      "Environment",
      "Payment Reference",
      "Gateway Order ID",
      "Session",
      "Class",
      "Amount (INR)",
      "Verified Revenue (INR)",
      "Status",
      "Verification Type",
      "Payment Method",
      "UTR Reference",
      "Created At",
      "Verified At",
    ],
    rows.map((r) => [
      new Date().toISOString(),
      r.payment_environment.toUpperCase(),
      r.payment_reference,
      r.gateway_order_id || "",
      r.academic_session,
      r.applying_class,
      (r.amount_paise / 100).toFixed(2),
      r.payment_status === "paid" ? (r.amount_paise / 100).toFixed(2) : "0.00",
      r.payment_status,
      r.verification_type,
      r.payment_method,
      r.utr_reference || "",
      r.created_at,
      r.verified_at || "",
    ])
  );

  await recordPaymentAudit(supabaseAdmin, {
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "PAYMENT_REPORT_EXPORTED",
    reason: `Exported ${rows.length} ${environment} records (status=${status})`,
  });

  return new NextResponse(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sigma-payments-${environment}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
