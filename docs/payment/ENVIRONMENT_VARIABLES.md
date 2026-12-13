# Payment Environment Variables (Server-Side Only)

| Variable | Purpose | Initial Value |
|---|---|---|
| `UPI_GATEWAY_BASE_URL` | Base HTTPS URL of separate Laravel gateway | *(empty until deployed)* |
| `UPI_GATEWAY_API_KEY` | Merchant `X-Api-Key` | *(secret)* |
| `UPI_GATEWAY_API_SECRET` | Merchant `X-Api-Secret` | *(secret)* |
| `UPI_GATEWAY_ENV` | Active environment (`sandbox` or `live`) | `sandbox` |
| `UPI_GATEWAY_MODE` | `http` (real gateway) or `mock` (dev/CI adapter) | `http` |
| `UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX` | Sandbox HMAC signing secret | *(secret)* |
| `UPI_GATEWAY_WEBHOOK_SECRET_LIVE` | Live HMAC signing secret (must differ from sandbox) | *(secret)* |
| `UPI_GATEWAY_LIVE_ENABLED` | Safety lock preventing accidental live charges | `false` |
| `PAYMENT_REQUIRE_MANUAL_REVIEW` | Keeps generic UPI UTR claims in manual review | `true` |
| `ADMISSION_APPLICATION_FEE_PAISE` | Fallback fee in paise (`10000` = ₹100.00) | `10000` |

Never prefix any payment secret with `NEXT_PUBLIC_`.
