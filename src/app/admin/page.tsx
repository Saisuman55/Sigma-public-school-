import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin-guard";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  await requireAdminPage();
  redirect("/admin/enquiries");
}
