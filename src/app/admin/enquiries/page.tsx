import { AdminEnquiriesClient } from "@/components/AdminEnquiriesClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import type { AdmissionEnquiry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const { supabase } = await requireAdminPage([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "ADMISSION_OFFICER",
    "VIEWER",
  ]);

  let enquiries: AdmissionEnquiry[] = [];
  let totalCount = 0;
  let loadError = "";

  const { data, count, error } = await supabase
    .from("admission_enquiries")
    .select(
      "id, reference_number, parent_name, mobile, email, student_name, interested_class, preferred_callback_method, preferred_callback_time, message, dpdp_consent, status, follow_up_notes, utm_source, utm_medium, utm_campaign, utm_content, landing_page, created_at, updated_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(0, 24);

  if (error) {
    loadError = "Unable to load admission enquiries. Please try refreshing.";
  } else {
    enquiries = (data ?? []) as AdmissionEnquiry[];
    totalCount = count ?? enquiries.length;
  }

  return (
    <AdminEnquiriesClient
      initialEnquiries={enquiries}
      initialTotalCount={totalCount}
      initialError={loadError}
    />
  );
}
