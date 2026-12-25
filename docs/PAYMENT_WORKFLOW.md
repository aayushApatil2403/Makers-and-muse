# Manual payment and inventory

```mermaid
flowchart TD
 A[Cart version and request UUID] --> B{Prices and stock valid?}
 B -->|No| C[409 review cart]
 B -->|Yes| D[Reserve all lines and clear cart atomically]
 D --> E[Await payment]
 E --> F[Submit 12 digit reference]
 F --> G{Staff matches actual SBI credit?}
 G -->|Yes| H[Claim unique credit and release to sellers]
 G -->|No| I[Reject and investigate]
 I --> F
 E --> J[Cancel and restore stock once]
 I --> J
 H --> K[Prepare, ship and deliver]
 K --> L[Review or support case]
```

All amounts are integer paise. Base price is the tax-inclusive catalogue price assumed for planning. Subtract the configured percentage coupon, add one box fee and one flat shipping charge per order. Confirm tax treatment, invoice split, coupon funding, shipping split, commission and packaging settlement with an accountant. Revenue cards show gross confirmed order value. Artist estimates cover product subtotal less rounded commission. The cards are not a settlement ledger.

Only production mode builds an actual UPI QR. A reference, receipt or screenshot is a claim. Staff must check payee account, settled credit, amount, time and order association independently, investigate mismatch or duplicate, and avoid asking the customer to pay twice. Never accept screenshots alone. Submitted references are locked during review. A verified reference stays consumed. The bank and the API have no automatic reconciliation link. Reconcile daily against the statement and review reversals. Hold uncertain and late credits for a separate resolution. No bank login, PIN or OTP belongs in this system.

Three outstanding reservations per customer are allowed. Release abandoned reservations manually after checking late credits. Design a timed expiry and exception queue before launch. Before marking a refund settled, check the actual reversal, reconcile inventory separately and attach a non-sensitive record reference. Automated payouts, partial refunds, adjustments and invoicing remain open.
