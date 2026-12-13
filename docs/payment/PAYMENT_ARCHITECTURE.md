# Payment Architecture — Sigma Public School

```mermaid
flowchart LR
  Parent["Parent Browser"] -->|"1. Select Class & Session"| NextAPI["Next.js API (/api/admissions/payments/create)"]
  NextAPI -->|"2. Store pending order (10000 paise)"| Supabase[("Supabase PostgreSQL + RLS")]
  NextAPI -->|"3. Server-to-server POST /api/v1/orders"| Gateway["Separate Laravel UPI Gateway (pay.sigmaschoolkhordha.com)"]
  Gateway -->|"4. Return opaque payment_url"| Parent
  Parent -->|"5. Complete UPI / UTR claim"| Gateway
  Gateway -->|"6. Signed HMAC Webhook (/api/webhooks/upi-gateway)"| WebhookAPI["Next.js Webhook Handler"]
  WebhookAPI -->|"7. Cross-check GET /api/v1/orders/{id}"| Gateway
  Admin["MFA Admin (/admin/payments/reconciliation)"] -->|"8. Verify Bank Credit (if manual review)"| Supabase
  Supabase -->|"9. Issue 1-time SHA-256 Access Token"| Form["/admissions/apply (CbseAdmissionForm)"]
```

## Service Boundaries
- **Sigma Website (Vercel / Next.js 15):** Hosts `/admissions/apply` fee gate, `/admissions/payment/*` status/return screens, server-only gateway adapter, HMAC webhook receiver, and `/admin/payments/*` monitoring portal.
- **UPI Gateway (Separate Laravel 12 Service):** Hosts merchant UPI account settings (privately in its MySQL DB), hosted checkout, QR/intent generation, and signed webhook delivery.
- **Supabase:** Stores `admission_payment_orders`, `admission_payment_events`, `payment_audit_logs`, `admission_access_tokens`, `payment_alerts`, and `payment_gateway_health_logs` behind strict `is_strict_aal2()` RLS.
