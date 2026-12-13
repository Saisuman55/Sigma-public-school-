# Production Readiness Checklist

Before enabling live collections (`UPI_GATEWAY_LIVE_ENABLED=true`, `UPI_GATEWAY_ENV=live`):
1. Confirm bank/NPCI authorization for commercial fee collection on the target UPI/PG account.
2. Deploy the separate Laravel UPI Gateway over HTTPS on `pay.sigmaschoolkhordha.com` with queue worker, scheduler, and automated MySQL backups.
3. Configure distinct `UPI_GATEWAY_WEBHOOK_SECRET_LIVE` and live API credentials in Vercel Production encrypted env vars.
4. Apply `20261213000002_admission_payments.sql` to Production Supabase after staging sign-off.
5. Verify MFA (`aal2`) enforcement on all `/admin/payments/*` routes and run end-to-end live ₹1/₹100 smoke tests.
