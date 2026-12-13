# Deploying `youpi-pg/YouPI-PG` for Sigma Public School (Free Tier)

This directory packages [`youpi-pg/YouPI-PG`](https://github.com/youpi-pg/YouPI-PG) (Node.js 20+ self-hosted UPI Payment Gateway) so you can deploy it on **Render Free Tier** or any Node.js/Docker host and connect it to your Sigma Public School Next.js website.

> **Note:** Your Vercel website continues working automatically with **Direct UPI Dynamic QR (`DIRECT_UPI_VPA`)** until you deploy `YouPI-PG` and set `YOUPI_API_URL` in Vercel.

---

## Step 1: Deploy `YouPI-PG` on Render (Free Tier)

1. Go to [render.com](https://render.com) → **New +** → **Web Service** → connect `Saisuman55/Sigma-public-school-`.
2. Set **Root Directory** to `deploy/youpi-pg` (uses `Dockerfile` and `render.yaml`) and choose the **Free** plan.
3. Configure your database / environment variables required by `YouPI-PG` (see the `youpi-pg/YouPI-PG` README) plus:
   - `YOUPI_ALLOWED_ORIGINS` = `https://sigma-public-school.vercel.app,https://sigmaschoolkhordha.com`
   - `YOUPI_ALLOWED_RETURN_ORIGINS` = `https://sigma-public-school.vercel.app,https://sigmaschoolkhordha.com`
4. Copy your deployed Render HTTPS URL (e.g. `https://sigma-youpi-pg.onrender.com`).

## Step 2: Configure YouPI-PG Admin

1. Open your YouPI-PG admin dashboard and add your school's UPI ID privately (never commit UPI IDs to GitHub).
2. Set the Merchant **Webhook URL** to:
   - `https://sigma-public-school.vercel.app/api/webhooks/youpi-pg` (or your custom domain `https://sigmaschoolkhordha.com/api/webhooks/youpi-pg`).
3. Copy your **Merchant ID**, **Merchant API Key**, and **Webhook Secret**.

## Step 3: Add Vercel Environment Variables (Never in GitHub) & Redeploy

In **Vercel Dashboard → Project Settings → Environment Variables**, add:

| Variable | Value |
|---|---|
| `YOUPI_API_URL` | `https://sigma-youpi-pg.onrender.com` (your YouPI-PG HTTPS URL) |
| `YOUPI_MERCHANT_ID` | *(Merchant UUID from YouPI-PG)* |
| `YOUPI_MERCHANT_API_KEY` | *(Merchant API key from YouPI-PG)* |
| `YOUPI_WEBHOOK_SECRET` | *(Webhook HMAC secret from YouPI-PG)* |
| `YOUPI_ENV` | `sandbox` (switch to `live` after testing) |
| `YOUPI_LIVE_ENABLED` | `false` (set `true` when ready for live collection) |
| `PAYMENT_REQUIRE_MANUAL_REVIEW` | `true` (recommended until you verify automatic observer reconciliation) |

Redeploy Vercel — `createGatewayOrder`, `getGatewayOrderStatus`, `checkGatewayHealth`, and `POST /api/webhooks/youpi-pg` will automatically route through **YouPI-PG**!
