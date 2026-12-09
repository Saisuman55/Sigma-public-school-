import { AdminSettingsClient } from "@/components/AdminSettingsClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import { getSchoolSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  const settings = await getSchoolSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
