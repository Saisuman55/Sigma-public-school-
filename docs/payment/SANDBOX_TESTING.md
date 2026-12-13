# Sandbox Testing Guide

- Keep `UPI_GATEWAY_ENV=sandbox`, `UPI_GATEWAY_LIVE_ENABLED=false`, and `PAYMENT_REQUIRE_MANUAL_REVIEW=true`.
- When no live Laravel sandbox instance is attached, set `UPI_GATEWAY_MODE=mock` in local/CI testing to exercise the full server-side order creation, checkout return, webhook HMAC verification, and manual reconciliation flows without real money.
- Automated Vitest suites (`src/__tests__/upi-gateway-client.test.ts`, `src/__tests__/upi-webhook.test.ts`, `src/__tests__/payment-flow-and-admin.test.ts`) test all gateway error modes, HMAC edge cases, idempotency, state transitions, and RBAC.
