import { redirect } from "next/navigation";
import { AdminAdmissionsClient } from "@/components/AdminAdmissionsClient";
import { verifyAdminSession } from "@/lib/auth/admin-guard";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";
import type { AdmissionApplication } from "@/lib/types";

export const dynamic = "force-dynamic";

export interface AdmissionDashboardStats {
  totalPurchased: number;
  paidPurchased: number;
  formsStarted: number;
  formsSubmitted: number;
  incompleteForms: number;
  docsAwaitingReview: number;
  origVerificationPending: number;
  origVerificationCompleted: number;
  awaitingDecision: number;
  liveFormFeePaise: number;
  sandboxFormFeePaise: number;
  activeEnv: "sandbox" | "live";
}

export default async function AdminAdmissionsPage() {
  const auth = await verifyAdminSession({
    allowedRoles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"],
    requireAal2: true,
  });

  if (!auth.ok) {
    if (auth.reason === "MFA_REQUIRED") redirect("/admin/mfa");
    if (auth.reason === "FORBIDDEN") redirect("/admin");
    redirect("/admin/login");
  }

  const [
    { data: appsData },
    { data: ordersData },
    { data: draftsData },
    { data: docsData },
    settings,
    disclosure,
  ] = await Promise.all([
    auth.supabase
      .from("admission_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    auth.supabase
      .from("admission_payment_orders")
      .select("id, amount_paise, payment_status, payment_environment, admission_application_id")
      .limit(1000),
    auth.supabase
      .from("admission_form_drafts")
      .select("id, form_status")
      .limit(1000),
    auth.supabase
      .from("admission_application_documents")
      .select("id, copy_review_status, is_active")
      .eq("is_active", true)
      .limit(2000),
    getSchoolSettings(),
    getDisclosureInfo(),
  ]);

  const apps = (appsData ?? []) as AdmissionApplication[];
  const orders = ordersData ?? [];
  const drafts = draftsData ?? [];
  const docs = docsData ?? [];
  const cfg = getGatewayConfig();

  const paidOrders = orders.filter((o) => o.payment_status === "paid");
  const liveFormFeePaise = paidOrders
    .filter((o) => o.payment_environment === "live")
    .reduce((s, o) => s + (o.amount_paise || 0), 0);
  const sandboxFormFeePaise = paidOrders
    .filter((o) => o.payment_environment === "sandbox")
    .reduce((s, o) => s + (o.amount_paise || 0), 0);

  const stats: AdmissionDashboardStats = {
    totalPurchased: orders.length,
    paidPurchased: paidOrders.length,
    formsStarted: drafts.length,
    formsSubmitted: apps.length,
    incompleteForms: drafts.filter((d) => d.form_status !== "submitted").length,
    docsAwaitingReview: docs.filter(
      (d) => d.copy_review_status === "uploaded" || d.copy_review_status === "under_review"
    ).length,
    origVerificationPending: apps.filter(
      (a) =>
        a.physical_verification_status === "pending" ||
        a.physical_verification_status === "partially_verified" ||
        a.physical_verification_status === "not_started"
    ).length,
    origVerificationCompleted: apps.filter(
      (a) => a.physical_verification_status === "verified"
    ).length,
    awaitingDecision: apps.filter(
      (a) => !a.admission_decision || a.admission_decision === "not_decided"
    ).length,
    liveFormFeePaise,
    sandboxFormFeePaise,
    activeEnv: cfg.environment,
  };

  return (
    <AdminAdmissionsClient
      initialApplications={apps}
      settings={settings}
      disclosure={disclosure}
      dashboardStats={stats}
    />
  );
}
