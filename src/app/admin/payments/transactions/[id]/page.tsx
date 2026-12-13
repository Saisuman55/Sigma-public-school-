import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock, CreditCard, ShieldCheck, Webhook } from "lucide-react";
import { AdminPaymentRefundClient } from "@/components/AdminPaymentRefundClient";
import { AdminShell } from "@/components/AdminShell";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { fetchPaymentOrderDetail } from "@/lib/payments/admin-payments";

export const dynamic = "force-dynamic";

export default async function AdminPaymentTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const { id } = await params;
  const { order, events, audits } = await fetchPaymentOrderDetail(
    guard.auth.supabase,
    id
  );
  if (!order) notFound();

  const timelineItems = [
    {
      at: order.created_at,
      title: "Payment Intent Created",
      detail: `Reference ${order.payment_reference} for ${order.applying_class} (${order.academic_session})`,
    },
    ...(order.gateway_order_id
      ? [
          {
            at: order.created_at,
            title: "Gateway Order Created",
            detail: `Gateway Order ID: ${order.gateway_order_id}`,
          },
        ]
      : []),
    ...events.map((ev) => ({
      at: ev.received_at,
      title: `Webhook Event: ${ev.event_type}`,
      detail: `Signature: ${ev.verification_result} • Processing: ${ev.processing_status}`,
    })),
    ...audits.map((au) => ({
      at: au.created_at,
      title: au.action,
      detail: `${au.old_status || "-"} -> ${au.new_status || "-"} (${au.actor_role}) ${
        au.reason ? `• ${au.reason}` : ""
      }`,
    })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/admin/payments/transactions"
              className="sps-btn inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#1D4F91] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to All Transactions
            </Link>
            <h1 className="mt-1 font-mono text-2xl font-bold text-[#102B52]">
              {order.payment_reference}
            </h1>
            <p className="text-sm text-[#475569]">
              Environment: <span className="font-semibold uppercase">{order.payment_environment}</span>{" "}
              • Current Status:{" "}
              <span className="font-semibold uppercase">{order.payment_status}</span>
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* A. Payment Information */}
          <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#102B52]">
              <CreditCard className="h-5 w-5 text-[#D9A441]" />
              Payment Information
            </h2>
            <dl className="mt-4 divide-y divide-[#DBD5C9] text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Sigma Payment Reference</dt>
                <dd className="font-mono font-semibold text-[#102B52]">
                  {order.payment_reference}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Gateway Order ID</dt>
                <dd className="font-mono text-[#102B52]">{order.gateway_order_id || "-"}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Amount</dt>
                <dd className="font-semibold text-[#102B52]">
                  ₹{(order.amount_paise / 100).toFixed(2)} {order.currency}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Provider / Method</dt>
                <dd className="text-[#102B52]">
                  {order.gateway_provider} / {order.payment_method}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">UTR Reference</dt>
                <dd className="font-mono text-[#102B52]">{order.utr_reference || "-"}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Verification Source</dt>
                <dd className="font-semibold text-[#102B52]">{order.verification_type}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#64748B]">Created / Verified</dt>
                <dd className="text-right text-xs text-[#475569]">
                  <div>{new Date(order.created_at).toLocaleString("en-IN")}</div>
                  <div>
                    {order.verified_at
                      ? `Verified ${new Date(order.verified_at).toLocaleString("en-IN")}`
                      : "Not verified"}
                  </div>
                </dd>
              </div>
            </dl>
          </section>

          {/* B & D. Admission & Gateway Metadata */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#102B52]">
                <ShieldCheck className="h-5 w-5 text-[#D9A441]" />
                Related Admission Context
              </h2>
              <dl className="mt-4 divide-y divide-[#DBD5C9] text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Academic Session</dt>
                  <dd className="font-semibold text-[#102B52]">{order.academic_session}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Class Applied For</dt>
                  <dd className="font-semibold text-[#102B52]">{order.applying_class}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Application Record</dt>
                  <dd className="font-mono text-xs text-[#102B52]">
                    {order.admission_application_id || "Awaiting form submission"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#102B52]">
                <Webhook className="h-5 w-5 text-[#D9A441]" />
                Gateway Synchronization
              </h2>
              <dl className="mt-4 divide-y divide-[#DBD5C9] text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Last Gateway Status</dt>
                  <dd className="font-mono text-[#102B52]">
                    {order.last_gateway_status || "-"}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Last Sync Time</dt>
                  <dd className="text-xs text-[#475569]">
                    {order.last_gateway_sync_at
                      ? new Date(order.last_gateway_sync_at).toLocaleString("en-IN")
                      : "-"}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#64748B]">Last Webhook Received</dt>
                  <dd className="text-xs text-[#475569]">
                    {order.last_webhook_at
                      ? new Date(order.last_webhook_at).toLocaleString("en-IN")
                      : "None"}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </div>

        {/* C. Chronological Payment Timeline */}
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#102B52]">
            <Clock className="h-5 w-5 text-[#D9A441]" />
            Chronological Payment Timeline
          </h2>
          <ol className="mt-4 space-y-3 border-l-2 border-[#D9A441] pl-4">
            {timelineItems.map((item, idx) => (
              <li key={idx} className="space-y-0.5">
                <div className="text-xs text-[#64748B]">
                  {new Date(item.at).toLocaleString("en-IN")}
                </div>
                <div className="text-sm font-semibold text-[#102B52]">{item.title}</div>
                <div className="text-xs text-[#475569]">{item.detail}</div>
              </li>
            ))}
          </ol>
        </section>

        <AdminPaymentRefundClient
          order={order}
          canManage={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
        />
      </div>
    </AdminShell>
  );
}
