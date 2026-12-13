import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentWebhooksClient } from "@/components/AdminPaymentWebhooksClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { fetchAdminPaymentEvents } from "@/lib/payments/admin-payments";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsWebhooksPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const events = await fetchAdminPaymentEvents(guard.auth.supabase, 200);

  return (
    <AdminShell>
      <AdminPaymentWebhooksClient
        events={events}
        canRetry={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
      />
    </AdminShell>
  );
}
