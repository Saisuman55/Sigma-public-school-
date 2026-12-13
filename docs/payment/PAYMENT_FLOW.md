# Payment Flow & Access Token Lifecycle

1. **Fee Notice (`/admissions/apply`):** Displays ₹100.00 application processing fee (configurable via `school_settings.admission_fee_paise`), clarifying it is not tuition and does not guarantee admission.
2. **Create Payment Intent (`POST /api/admissions/payments/create`):** Server reads `admission_fee_paise` (ignores any browser amount), generates opaque `SPS-ADM-PAY-<12HEX>`, creates pending order, calls `POST /api/v1/orders`, and returns `{ paymentReference, paymentUrl }`.
3. **Checkout & Return (`/admissions/payment/return`):** Browser redirect never marks an order paid. Page queries `GET /api/admissions/payments/[reference]` for server-confirmed state.
4. **Verification & Token Issuance:** Only when order reaches `paid` (via verified PG webhook + server lookup, OR MFA admin **"Verify Payment Against Bank Record"**), the server issues a 32-byte one-time `admission_access_token` (SHA-256 hash stored, 2-hour expiry).
5. **Form Unlock & Submission (`POST /api/admissions/apply`):** Validates and atomically consumes the token, persists `admission_applications`, and links `admission_payment_orders.admission_application_id`.
