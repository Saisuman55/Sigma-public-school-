import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AdmissionPaymentEvent,
  AdmissionPaymentOrder,
  PaymentAlert,
  PaymentAuditLog,
  PaymentGatewayHealthLog,
} from "@/lib/types";

export async function fetchAdminPaymentOrders(
  supabase: SupabaseClient,
  limit = 500
): Promise<AdmissionPaymentOrder[]> {
  const { data } = await supabase
    .from("admission_payment_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AdmissionPaymentOrder[];
}

export async function fetchAdminPaymentAlerts(
  supabase: SupabaseClient,
  limit = 50
): Promise<PaymentAlert[]> {
  const { data } = await supabase
    .from("payment_alerts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as PaymentAlert[];
}

export async function fetchAdminPaymentEvents(
  supabase: SupabaseClient,
  limit = 200
): Promise<AdmissionPaymentEvent[]> {
  const { data } = await supabase
    .from("admission_payment_events")
    .select("*")
    .order("received_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AdmissionPaymentEvent[];
}

export async function fetchAdminGatewayHealthLogs(
  supabase: SupabaseClient,
  limit = 30
): Promise<PaymentGatewayHealthLog[]> {
  const { data } = await supabase
    .from("payment_gateway_health_logs")
    .select("*")
    .order("checked_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as PaymentGatewayHealthLog[];
}

export async function fetchPaymentOrderDetail(
  supabase: SupabaseClient,
  id: string
): Promise<{
  order: AdmissionPaymentOrder | null;
  events: AdmissionPaymentEvent[];
  audits: PaymentAuditLog[];
}> {
  const [{ data: order }, { data: events }, { data: audits }] =
    await Promise.all([
      supabase
        .from("admission_payment_orders")
        .select("*")
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("admission_payment_events")
        .select("*")
        .eq("payment_order_id", id)
        .order("received_at", { ascending: true }),
      supabase
        .from("payment_audit_logs")
        .select("*")
        .eq("payment_order_id", id)
        .order("created_at", { ascending: true }),
    ]);

  return {
    order: (order as AdmissionPaymentOrder | null) ?? null,
    events: (events ?? []) as AdmissionPaymentEvent[],
    audits: (audits ?? []) as PaymentAuditLog[],
  };
}
