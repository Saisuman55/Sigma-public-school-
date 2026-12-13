import { redirect } from "next/navigation";
import { AdminAdmissionsClient } from "@/components/AdminAdmissionsClient";
import { verifyAdminSession } from "@/lib/auth/admin-guard";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import type { AdmissionApplication } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminAdmissionsPage() {
  // Strict MFA (aal2) required & VIEWER excluded for confidential admission records
  const auth = await verifyAdminSession({
    allowedRoles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"],
    requireAal2: true,
  });

  if (!auth.ok) {
    if (auth.reason === "MFA_REQUIRED") {
      redirect("/admin/mfa");
    }
    if (auth.reason === "FORBIDDEN") {
      redirect("/admin");
    }
    redirect("/admin/login");
  }

  const [{ data }, settings, disclosure] = await Promise.all([
    auth.supabase
      .from("admission_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    getSchoolSettings(),
    getDisclosureInfo(),
  ]);

  return (
    <AdminAdmissionsClient
      initialApplications={(data ?? []) as AdmissionApplication[]}
      settings={settings}
      disclosure={disclosure}
    />
  );
}
