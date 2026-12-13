# Webhook Security Specification

- **Endpoint:** `POST /api/webhooks/upi-gateway`
- **Raw Body Verification:** Reads unmodified `await request.text()` prior to `JSON.parse`.
- **Signature Header:** `X-Signature: t=<unix-seconds>,v1=<64-hex-hmac>`
- **HMAC Input:** `${t}.${rawBody}` with HMAC-SHA256 using `UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX` (or `_LIVE` when `UPI_GATEWAY_LIVE_ENABLED=true` and `UPI_GATEWAY_ENV=live`).
- **Replay Defense:** Rejects timestamps outside ±300 seconds (5 minutes) with HTTP `401`.
- **Constant-Time Comparison:** Uses `crypto.timingSafeEqual`.
- **Idempotency & Ordering:** Enforces unique `event_id` in `admission_payment_events` and ignores stale `event_sequence` numbers.
- **Server-to-Server Cross-Check:** Before transitioning to `paid`, calls `GET /api/v1/orders/{orderNo}` and verifies `client_order_id`, `amount`, `currency === 'INR'`, and `environment`.
