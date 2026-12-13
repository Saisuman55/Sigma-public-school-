import { redirect } from "next/navigation";
import { AdminAdmissionsClient } from "@/components/AdminAdmissionsClient";
import { verifyAdminSession } from "@/lib/auth/admin-guard";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import type { AdmissionApplication } from "@/lib/types";

export const dynamic = "force-dynamic";

export interface AdmissionDashboardStats {
  formsStarted: number;
  formsSubmitted: number;
  incompleteForms: number;
  docsAwaitingReview: number;
  origVerificationPending: number;
  origVerificationCompleted: number;
  eligibilityReviewPending: number;
  awaitingPrincipalReview: number;
  approvedApplications: number;
  rejectedApplications: number;
  awaitingDecision: number;
  classCounts: { className: string; count: number }[];
}

export default async function AdminAdmissionsPage() {
  const auth = await verifyAdminSession({
    allowedRoles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"],
    requireAal2: false,
  });

  if (!auth.ok) {
    if (auth.reason === "MFA_REQUIRED") redirect("/admin/mfa");
    if (auth.reason === "FORBIDDEN") redirect("/admin");
    redirect("/admin/login");
  }

  const [
    { data: appsData },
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
  const drafts = draftsData ?? [];
  const docs = docsData ?? [];

  const classMap = new Map<string, number>();
  for (const a of apps) {
    classMap.set(a.applying_class, (classMap.get(a.applying_class) ?? 0) + 1);
  }

  const stats: AdmissionDashboardStats = {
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
    eligibilityReviewPending: apps.filter(
      (a) =>
        a.age_eligibility_review_requested ||
        a.age_proof_alternative_requested ||
        a.rule_6_5_post_cutoff
    ).filter((a) => a.principal_review_status === "PENDING_REVIEW").length,
    awaitingPrincipalReview: apps.filter(
      (a) => a.principal_review_status === "PENDING_REVIEW"
    ).length,
    approvedApplications: apps.filter(
      (a) => a.admission_decision === "approved" || a.status === "ADMITTED"
    ).length,
    rejectedApplications: apps.filter(
      (a) => a.admission_decision === "not_approved"
    ).length,
    awaitingDecision: apps.filter(
      (a) => !a.admission_decision || a.admission_decision === "not_decided"
    ).length,
    classCounts: Array.from(classMap.entries()).map(([className, count]) => ({
      className,
      count,
    })),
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
