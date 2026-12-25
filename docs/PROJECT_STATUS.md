# Project handoff · 18 December 2026

Source release 0.1.0. Start locally through README.md. Work only from this package and its owner brief. The design references cover customer shopping, artist studio, administration and chat moderation. The partner's comparison stack and older storefronts are outside scope.

## How the website works

The React website in **web/** shows the shop, account, chat and staff screens. It sends requests to **api/**, the Node and Express server. The server checks permissions, calculates prices and updates Firestore. A future phone app can use the same API. Local demo accounts bypass real sign-in. Restarting the emulator clears records but leaves uploaded files in **data/**.

Start with [setup](SETUP_GUIDE.md), then use the [file map](FOLDER_STRUCTURE.md), [database guide](DATABASE.md) and [API guide](API_DOCUMENTATION.md). Edit source files in web/ and api/. The build replaces web/dist/. Keep the ivory background, olive controls, Lora headings and DM Sans body text in web/style.css. Compare against previews/ at desktop and phone widths.

## Changes since the packaged release

- The staff Products page now reads the moderation queue. The public catalog previously replaced that queue and hid pending submissions.
- A coupon applied in the cart now reaches checkout. The selection lasts in the current page session and clears on successful order creation. The server rechecks discounts at checkout.
- Payments now supports status filtering and successive pages. Finance still receives only payment fields. Other lists and dashboard totals remain bounded.
- Catalog responses now select public fields explicitly. Product pages hide missing artist links and respect the API limit of 20 units per item.

## Priorities before commercial use

1. **Inventory and money.** Unpaid orders can hold inventory indefinitely. Define an expiry window and a procedure for late payments first. A proposed follow-up would record an expiry on new reservations and release eligible stock once in a transaction. It would need a scheduled process, handling for existing holds, and separate reconciliation of disputed credits. Keep claims under review protected. No migration or worker has been added.
2. **Visibility and privacy.** Extend paging to orders, seller sales, listings, tickets and events. Currently a valid order can be missing from My orders and the pay page may be blank. Verify suspension handling for public listings, simultaneous chat reports and push removal at logout. See [security review](SECURITY.md).
3. **Configuration.** This copy has no Git history or root .env. Preserve a private versioned baseline before team changes. The CI workflow is a template. Local development requires no cloud secrets. For approved staging, configure Firebase identity, App Check, IAM, private S3, the hosting/API domains, TLS and optional push. Replace api.example.invalid and REPLACE_BUCKET. Set VITE_API at frontend build time and server values from .env.example separately. Verify shipping, commission, tax settings and merchant details. Keep launch approval disabled. See [deployment](DEPLOYMENT.md).
4. **Release evidence.** Validate real sign-in, backups, alerts, accessibility and performance in the approved environment. Resolve the business decisions in [architecture](ARCHITECTURE.md) and [launch gates](READINESS.md). The local payment simulation never checks a bank.

For each change update the affected guides, [requirements](PROJECT_REQUIREMENTS.md) when scope changes and [test record](TESTING_REPORT.md). Explain architecture or data changes, migration impact and rollback before implementation.

## Feature coverage

| Phase | Current status, files and evidence | Next action |
|---|---|---|
| 1–2 definition and architecture | Requirements, data contract, ARCHITECTURE.md, roles and API boundaries documented | Confirm commercial rules and legal owner |
| 3 development | package lock, local Firestore runner and CI template | Verify clean CI runner |
| 4 identity | api/store.js, web/client.js and rules. Direct access denied locally. Hosted identity untested | Configure separate Firebase staging and test revocation, SMS and TOTP |
| 5 API | api/main.js, market.js and openapi.json. Strict command schemas, local role tests | Pagination, full response contract and load limits |
| 6 interface | web/ React responsive pages and authored product imagery. Chromium screenshots | Physical phone, accessibility and more browsers |
| 7–8 shopping and artists | Account, listings, applications, stock, cart, wishlist and profile. API approvals and concurrent allocation verified | Product edit UI, variants, additional addresses, full profile tools and consistent stock history |
| 9 payments | api/orders.js local lifecycle verified | Reservation expiry, bank exception handling, invoicing and settlements |
| 10 administration | Studio.jsx queues, coupons, dispute closure and audit events | Config management, exports, payout ledger, case escalation |
| 11 discovery and chat | Private moodboard saves, filters, basic gift ranking, single-artist box, custom request messages and changes, optional FCM code | Full board sharing/editing, saved multi-step boxes, multiple custom requests per chat, push lifecycle, more gift preferences |
| 12 privacy and performance | Legal drafts, product metadata, lazy assets and route split | Publish reviewed notices, consent and erasure workflow, SEO sitemap, canonical URLs and performance checks |
| 13 QA | Local API, rules, recovery and browser checks. See TESTING_REPORT.md | Complete ASVS evidence and staging matrix |
| 14–16 staging, readiness and launch | Staging templates only. NO-GO. No external deployment or charges authorised | Owner-controlled cloud configuration and readiness gates |
| 17 operations | Runbooks prepared. Monitoring and backup scheduling unverified | Test alerts and full restoration |

Continue with the high-priority controls in SECURITY.md. No production credentials are needed in chat. Current local limit assumptions and decisions are in ARCHITECTURE.md. Keep this file and PROJECT_REQUIREMENTS.md updated with every scope change.

## Role-specific demo

Admin, Finance and Artist sign-ins use dedicated navigation and settings. The logo returns to the current work area. The storefront belongs to visitors and customers. Switching with All pages is local only. The API continues to enforce permissions. Artist earnings show estimates by order. Admin has review queues, while finance starts with Payments.

On a fresh local server, api/seed.js loads api/demo.js to create eight example orders, matching inventory, payment claims and credits, review queues, support cases, chat and shopping data. API unit tests use the smaller baseline. Browser tests use the populated demo. See the [walkthrough](../README.md) for sample values. No cloud data or schema changes are required.
