# Payment Incident Runbook

- **Gateway Outage:** `/admin/payments/gateway` reports `UNAVAILABLE`. Existing `admission_payment_orders` remain inspectable; `/admissions` Quick Enquiry remains 100% operational.
- **Failed Webhook Delivery:** Check `/admin/payments/webhooks` (filter `Failed` / `Invalid`). Use **Check Gateway Status** on `/admin/payments/pending` or idempotent **Retry Event** for authenticated stored events.
- **Duplicate Event Delivery:** `admission_payment_events.event_id` unique constraint absorbs duplicates as `DUPLICATE` with zero double-counting.
- **Secret Rotation:** Generate new API/webhook secrets in Gateway Admin, update Vercel env vars, redeploy, and verify in `/admin/payments/gateway`.
- **Database Restore / Backup:** Use Supabase Point-in-Time / daily snapshots for Sigma DB and scheduled `mysqldump` for the separate Laravel Gateway DB.
