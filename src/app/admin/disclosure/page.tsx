import { AdminDisclosureClient } from "@/components/AdminDisclosureClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import { getDisclosureInfo } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminDisclosurePage() {
  await requireAdminPage([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
  ]);
  const disclosure = await getDisclosureInfo();
  return <AdminDisclosureClient initialDisclosure={disclosure} />;
}
