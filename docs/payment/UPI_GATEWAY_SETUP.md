# UPI Gateway Setup Guide (Separate Laravel Service)

1. Provision separate PHP 8.2+ hosting with MySQL 8.0 / MariaDB 10.x+ and HTTPS (suggested subdomain: `pay.sigmaschoolkhordha.com`). Do not deploy to Vercel.
2. Download the pinned release/commit `1c221cfcd2cad3d638b6ecb34574446ff26bb274` from `mynkdev-21/upi-gateway` and point web document root strictly to `public/`.
3. Complete `/install` wizard, configure queue worker (`php artisan queue:work`) and scheduler (`php artisan schedule:run`), and verify the installer is locked.
4. In Gateway Admin → Settings:
   - Add `sigmaschoolkhordha.com` (and staging preview domain if testing) to **Allowed Redirect Domains**.
   - Configure Webhook URL: `https://<sigma-host>/api/webhooks/upi-gateway`.
   - Copy Sandbox API Key, Secret, and Sandbox Webhook Secret into Sigma's server-side environment variables.
5. Configure your UPI Payment Account privately inside Gateway Admin → Payment Accounts (never commit UPI IDs to GitHub).
