import { AdminEnquiriesClient } from "@/components/AdminEnquiriesClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import type { AdmissionEnquiry } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const { supabase } = await requireAdminPage([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "ADMISSION_OFFICER",
    "VIEWER",
  ]);

  const resolvedParams = searchParams ? await searchParams : {};
  const rawPage = Number.parseInt(resolvedParams.page || "1", 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const fromIdx = (currentPage - 1) * PAGE_SIZE;
  const toIdx = fromIdx + PAGE_SIZE - 1;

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
    .range(fromIdx, toIdx);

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
      currentPage={currentPage}
      pageSize={PAGE_SIZE}
      initialError={loadError}
    />
  );
}
