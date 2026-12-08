import { AdminEnquiriesClient } from "@/components/AdminEnquiriesClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AdmissionEnquiry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const supabase = await createServerSupabaseClient();
  let enquiries: AdmissionEnquiry[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("admission_enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      enquiries = data as AdmissionEnquiry[];
    }
  }

  return <AdminEnquiriesClient initialEnquiries={enquiries} />;
}
