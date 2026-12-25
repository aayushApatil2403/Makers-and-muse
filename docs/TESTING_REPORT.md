# Verification record · 18 December 2026

## Windows follow-up · 18 December 2026

Node 24.22.3, Temurin 21.0.13.1, existing packages, cached Firestore emulator and Playwright using installed Microsoft Edge via CHROMIUM_PATH. The default Playwright browser executable was absent. The final npm.cmd run browser completed successfully. All 12 Node tests passed, followed by the browser walkthrough. npm.cmd audit --audit-level=high reported zero known vulnerabilities. A fresh Windows install and hosted services remain unverified.

New coverage includes 155 synthetic orders with identical timestamps, status and all-payment paging, finance field restrictions, denied non-staff access, public catalog field selection, a 10% coupon carried from cart to checkout, pending listing approval, a filtered payment decision and seller preparation. Browser screenshots from this run are in data/. The archived output and previews below refer to the earlier Linux run.

## Original Linux run

Clean export of Git revision a32de16. Linux, Node 24.24.0, JDK 21, Firestore emulator 1.19.8, Supertest and Playwright with a separate Chromium binary. Ran npm ci, npm run browser (includes production frontend build, API tests, emulator rules tests, recovery fixture and UI) and npm audit. The clean run exited 0. See TEST_OUTPUT.txt and the screenshots under previews/. No live cloud, bank, production or external customer data was used.

| Test and expectation | Actual result | Status |
|---|---|---|
| Identity, role, client prices, foreign origin | Unknown rejected, unauthorised changes denied, extra price invalid | PASS |
| Shared cart, stale state, repeated order, payment and fulfilment | Stale version rejected, same request returned same order, mismatched credit and repeat credit refused, only assigned seller could progress order | PASS |
| Last-unit race | Simultaneous requests returned 200 and 409, stock zero | PASS |
| Chat and attachments | Invalid media rejected, private image restricted, admin read required report, block stopped messages | PASS |
| Suspended customer | Access denied, restoration command completed | PASS |
| Chat listener | Other user denied, recipient received changed timestamp | PASS |
| Artist and image approval | Private before approval, product image public after review, proof remained restricted | PASS |
| Reviewer conflict and disclosure | Self-approval blocked, internal note and UTR absent from buyer state | PASS |
| Recovery fixture | Wrote sample order and event to file, restored to separate emulator path and compared both | PASS |
| Firestore rules | Guests, authenticated users and admin-claim clients denied direct access in seven collections | PASS |
| Chromium flow | Home, browse, add, address, submit, approve, mark preparing, next action visible. Width checks at 390, 1320 and 1360 pixels on selected pages | PASS |
| npm audit | Zero known vulnerabilities reported for the lockfile at test time | PASS |

The initial browser executable was unavailable. Playwright used a separately installed Chromium binary. A runner error on intentional shutdown and intermittent fixture interference after the stock test were addressed by handling planned termination and resetting only the local emulator before UI tests. Retesting passed. High-severity self-review and medium-severity data exposure were corrected with regression coverage. See SECURITY.md.

Untested: Windows, other browsers and physical phones, accessibility conformance, performance under load and Core Web Vitals, all edge-case UI controls, hosted accounts, app attestation, OTP/MFA recovery, image links on S3, real FCM, DNS, IAM, deployed rules, full backup/restore, actual payment and tax handling. The cart test simulates another client through HTTP. No mobile app has been built.

The subsequent local preview run passed all 12 tests and the Edge walkthrough including logo playback, Replay and switching from Artist to Finance, Admin, Customer and Visitor.

Role-specific demo follow-up on Windows and Edge passed 12 Node tests and the browser flow. A separate 390 × 844 viewport check opened 21 work menu destinations (8 Artist, 10 Admin, 3 Finance), confirmed the selected role and a page heading, and found no storefront navigation, footer, horizontal document overflow or uncaught page errors. This check covers navigation, not every action.

The loading screen check in tests/loading.mjs holds individual responses in Edge at 390 × 844 to verify the logo during startup, sign-in and payment filtering. It simulates payment and startup failures, checks for recovery controls and saves data/loading.png. Run via npm run browser or run node tests/loading.mjs against the local demo.

The contact and upload update passed 13 Node tests, the Edge walkthrough and loading recovery. Tests exercise incorrect and correct demo codes, account switching, saved profile values after refresh, malformed contacts, restricted contact visibility, invalid files, mismatched MIME types and oversized chat uploads. Hosted email and phone verification still need staging tests.
