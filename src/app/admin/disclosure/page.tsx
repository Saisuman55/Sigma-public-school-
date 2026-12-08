import { AdminDisclosureClient } from "@/components/AdminDisclosureClient";
import { getDisclosureInfo } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminDisclosurePage() {
  const disclosure = await getDisclosureInfo();
  return <AdminDisclosureClient initialDisclosure={disclosure} />;
}
