# UPI Gateway Source Audit

- **Repository:** `https://github.com/mynkdev-21/upi-gateway`
- **Pinned Commit:** `1c221cfcd2cad3d638b6ecb34574446ff26bb274` (2026-12-03 — `fix: clarify and test checkout redirect domains in settings`)
- **License:** MIT License
- **Runtime Requirements:** Laravel 12, PHP 8.2+, MySQL 8.0 or MariaDB 10.x/11.x, HTTPS, Laravel Queue worker & Scheduler.

## Supported Integrations
1. **Generic UPI ID:** QR + UPI intent with manual UTR submission and merchant/admin review (`under_review` / `submitted_utr`). Requires manual bank-statement reconciliation.
2. **Paytm for Business / Paytm PG / PhonePe PG:** Official merchant integrations requiring approved commercial onboarding and credentials.

## Audited API Endpoints (`routes/api.php` → `OrderApiController`)
- `POST /api/v1/orders` (`X-Api-Key`, `X-Api-Secret`)
  - Validates `amount` in **INR rupees** (`1..100000`, `decimal:0,2`), `client_order_id` (`A-Za-z0-9_-`, max 64, unique per merchant+environment), optional `redirect_url` (`https://` allowlisted in merchant settings).
  - Returns `201 { success: true, data: Order.toApiArray() }` containing `order_id` (`order_no`), `client_order_id`, `amount`, `currency`, `status`, `verified_by`, `environment`, `payment_url`, `utr`, `submitted_utr`, `paid_at`, `expires_at`.
- `GET /api/v1/orders/{orderNo}` (`X-Api-Key`, `X-Api-Secret`)
  - Accepts `order_no` or `client_order_id`, refreshes provider status via `OrderService::check`, returns `{ success: true, data: ... }`.

## Webhook Signature Specification (`app/Support/WebhookSignature.php`)
- Header: `X-Signature: t=<unix-seconds>,v1=<64-hex-hmac>`
- Signed string: `${timestamp}.${exact_raw_request_body}` via HMAC-SHA256 using the isolated Sandbox or Live webhook secret.
- Replay tolerance: 300 seconds (5 minutes); rejects duplicate keys, non-hex signatures, and unexpected parameters.
- Events (`WebhookOutboxService.php`): `order.paid`, `order.expired`, `order.under_review`, `order.failed`, `order.pending`, `order.timeout`, carrying `event_id` (UUID) and `event_sequence` (monotonic integer).

## Known Limitations & Unresolved Concerns
1. **Generic / Personal UPI ID:** Manual UTR claims are not bank-confirmed automatic settlements; `PAYMENT_REQUIRE_MANUAL_REVIEW=true` must remain active until an approved commercial PG is configured.
2. **INR Unit Difference:** Gateway API accepts `amount` in INR rupees (`100`), whereas Sigma stores `amount_paise` (`10000`). Conversion (`amountPaise / 100`) is enforced inside `src/lib/payments/upi-gateway.ts`.
3. **Deployment Prerequisites:** Separate PHP 8.2+ hosting (`pay.sigmaschoolkhordha.com`), MySQL/MariaDB, queue worker, scheduler, and allowlisted redirect domain (`sigmaschoolkhordha.com`).
