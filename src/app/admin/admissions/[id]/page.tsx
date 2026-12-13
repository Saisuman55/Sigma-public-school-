import { notFound, redirect } from "next/navigation";
import { AdminAdmissionDetailClient } from "@/components/AdminAdmissionDetailClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import type {
  AdmissionApplication,
  AdmissionApplicationDocument,
  AdmissionPaymentOrder,
  AdmissionVerificationAuditLog,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminAdmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const { id } = await params;

  const { data: app } = await guard.auth.supabase
    .from("admission_applications")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!app) notFound();

  const [{ data: docs }, { data: audits }, { data: order }] = await Promise.all([
    guard.auth.supabase
      .from("admission_application_documents")
      .select("*")
      .eq("application_id", id)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    guard.auth.supabase
      .from("admission_verification_audit_logs")
      .select("*")
      .eq("application_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    app.payment_order_id
      ? guard.auth.supabase
          .from("admission_payment_orders")
          .select("*")
          .eq("id", app.payment_order_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <AdminAdmissionDetailClient
      application={app as AdmissionApplication}
      documents={(docs ?? []) as AdmissionApplicationDocument[]}
      paymentOrder={(order as AdmissionPaymentOrder | null) ?? null}
      auditLogs={(audits ?? []) as AdmissionVerificationAuditLog[]}
      canDecide={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
    />
  );
}
