# Payment Reconciliation Procedure (Generic UPI / Manual UTR)

1. Parent submits a UTR claim via Gateway checkout; webhook/status marks the order `under_review` / `manual_verification_required`.
2. An MFA-authenticated (`aal2`) `SUPER_ADMIN` or `SCHOOL_ADMIN` (with payment verification permission) opens `/admin/payments/reconciliation`.
3. Administrator checks the school's actual bank statement and confirms:
   - Exact ₹100.00 credit received
   - Correct recipient account
   - Matching UTR reference (no duplicate UTR across orders)
4. Click **Verify Payment Against Bank Record**, enter mandatory verification note, and confirm. The server updates `admission_payment_orders` to `paid`, sets `verification_type = 'MANUAL_BANK_VERIFIED'`, writes an immutable `payment_audit_logs` row, and enables one-time access token generation.
5. Invalid claims are rejected via **Reject Payment Claim** with a mandatory reason (`UTR not found`, `Amount mismatch`, `Duplicate UTR`, etc.) and remain auditable.
