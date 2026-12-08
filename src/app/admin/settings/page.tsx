import { AdminSettingsClient } from "@/components/AdminSettingsClient";
import { getSchoolSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSchoolSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
