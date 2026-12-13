# Deploying `mynkdev-21/upi-gateway` for Sigma Public School

This directory packages the pinned release of [`mynkdev-21/upi-gateway`](https://github.com/mynkdev-21/upi-gateway) (commit `1c221cfcd2cad3d638b6ecb34574446ff26bb274`) into a production-ready PHP 8.2 + Nginx + Supervisor container (serving `public/`, running `artisan queue:work`, and running `artisan schedule:run`).

> **Note:** Your Vercel website continues working automatically with **Direct UPI Dynamic QR (`DIRECT_UPI_VPA`)** until you deploy this service and set `UPI_GATEWAY_BASE_URL` in Vercel.

---

## Option A: Deploy on Railway (Recommended Easiest Host)

1. Create a new Railway project and add a **MySQL** database service.
2. Add a new service from this repository with **Root Directory** set to `deploy/upi-gateway` (Railway will automatically use `railway.toml` + `Dockerfile`).
3. Set the MySQL environment variables (`DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `APP_URL`, `APP_ENV=production`, `APP_DEBUG=false`, `QUEUE_CONNECTION=database`).
4. Generate a public HTTPS domain in Railway (e.g., `https://pay.sigmaschoolkhordha.com` or `*.up.railway.app`).

## Option B: Deploy on Render (Docker Web Service)

1. Provision a managed MySQL 8.0+ database (e.g., Aiven, PlanetScale, DigitalOcean, or Railway MySQL).
2. Create a **Web Service** on Render pointing to this repo with **Root Directory** `deploy/upi-gateway` (or import `deploy/upi-gateway/render.yaml`).
3. Fill in the `DB_*` and `APP_URL` environment variables.

## Option C: Deploy on a Linux VPS with Docker Compose

```bash
cd deploy/upi-gateway
cp .env.example .env
# Edit .env with strong DB passwords and your HTTPS APP_URL
docker compose up -d --build
```

Put a reverse proxy (Caddy or Nginx + Certbot) in front of `127.0.0.1:8080` for HTTPS.

---

## Post-Deploy Setup (Required Once)

1. Open `https://<your-gateway-host>/install` and complete the setup wizard, then confirm `/install` is locked.
2. Log in to the Gateway Admin panel:
   - **Payment Accounts:** Add your school's UPI ID or Paytm PG / PhonePe PG credentials privately (never commit UPI IDs to GitHub).
   - **Allowed Redirect Domains:** Add `sigma-public-school.vercel.app` and `sigmaschoolkhordha.com`.
   - **Webhook URL:** Set to `https://sigma-public-school.vercel.app/api/webhooks/upi-gateway` (or `https://sigmaschoolkhordha.com/api/webhooks/upi-gateway`).
3. Copy your **API Key**, **API Secret**, and **Webhook Secret** into **Vercel Dashboard → Settings → Environment Variables**:
   - `UPI_GATEWAY_BASE_URL` = `https://<your-gateway-host>`
   - `UPI_GATEWAY_API_KEY` = *(from Gateway Admin)*
   - `UPI_GATEWAY_API_SECRET` = *(from Gateway Admin)*
   - `UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX` = *(from Gateway Admin)*
   - `UPI_GATEWAY_WEBHOOK_SECRET_LIVE` = *(live secret, different from sandbox)*
   - `UPI_GATEWAY_ENV` = `sandbox` (switch to `live` only after sandbox verification)
   - `UPI_GATEWAY_LIVE_ENABLED` = `false` (set `true` only when ready for live collection)
4. Redeploy Vercel and check `/admin/payments/gateway` to confirm **Gateway Health** reports `SANDBOX_ONLY` or `OPERATIONAL`.
