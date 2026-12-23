import {
  AdminEnquiriesClient,
  type LinkedAdmissionSummary,
} from "@/components/AdminEnquiriesClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import type { AdmissionEnquiry } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const { role, supabase } = await requireAdminPage([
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
  const linkedByEnquiryId: Record<string, LinkedAdmissionSummary[]> = {};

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

    const canViewApplications = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(role);
    if (canViewApplications && enquiries.length > 0) {
      const mobiles = Array.from(
        new Set(
          enquiries
            .map((e) => e.mobile.replace(/\D/g, "").slice(-10))
            .filter((m) => m.length === 10)
        )
      );
      if (mobiles.length > 0) {
        const { data: apps } = await supabase
          .from("admission_applications")
          .select(
            "id, reference_no, student_name, applying_class, primary_mobile, email, status, physical_verification_status, admission_decision, created_at"
          )
          .in("primary_mobile", mobiles);

        const appList = apps ?? [];
        const appIds = appList.map((a) => a.id);
        const docsByAppId = new Map<
          string,
          {
            id: string;
            document_type: string;
            original_file_name: string;
            copy_review_status: string;
            original_verification_status: string;
          }[]
        >();

        if (appIds.length > 0) {
          const { data: docs } = await supabase
            .from("admission_application_documents")
            .select(
              "id, application_id, document_type, original_file_name, copy_review_status, original_verification_status"
            )
            .in("application_id", appIds)
            .eq("is_active", true);

          for (const d of docs ?? []) {
            if (!d.application_id) continue;
            const arr = docsByAppId.get(d.application_id) ?? [];
            arr.push({
              id: d.id,
              document_type: d.document_type,
              original_file_name: d.original_file_name,
              copy_review_status: d.copy_review_status,
              original_verification_status: d.original_verification_status,
            });
            docsByAppId.set(d.application_id, arr);
          }
        }

        for (const enq of enquiries) {
          const cleanMobile = enq.mobile.replace(/\D/g, "").slice(-10);
          const cleanEmail = enq.email.trim().toLowerCase();
          const matched = appList.filter(
            (a) =>
              (cleanMobile && a.primary_mobile === cleanMobile) ||
              (cleanEmail && a.email.trim().toLowerCase() === cleanEmail)
          );
          if (matched.length > 0) {
            linkedByEnquiryId[enq.id] = matched.map((a) => ({
              id: a.id,
              reference_no: a.reference_no,
              student_name: a.student_name,
              applying_class: a.applying_class,
              status: a.status,
              physical_verification_status: a.physical_verification_status,
              admission_decision: a.admission_decision,
              created_at: a.created_at,
              documents: docsByAppId.get(a.id) ?? [],
            }));
          }
        }
      }
    }
  }

  return (
    <AdminEnquiriesClient
      initialEnquiries={enquiries}
      initialTotalCount={totalCount}
      currentPage={currentPage}
      pageSize={PAGE_SIZE}
      initialError={loadError}
      linkedByEnquiryId={linkedByEnquiryId}
    />
  );
}
