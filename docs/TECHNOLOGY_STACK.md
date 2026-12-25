# Technology and ownership

| Component | Purpose and rationale | Owner responsibility |
|---|---|---|
| React, Tailwind CSS, Vite, Lucide and local font files | Responsive views and a reusable visual system, compiled into static files | Review brand and content rights |
| Node 24, Express 5 and Zod | One REST service validates data for web and mobile | Patch runtime and pinned packages |
| Firebase Authentication, Identity Platform and App Check | Identity, phone linking, TOTP and client verification | Provider settings, billing, abuse controls |
| Cloud Firestore and Admin SDK | Shared state and inventory transactions | Rules, IAM, index cost and recovery |
| Firebase Hosting and Hostinger DNS | Static delivery and domain control | DNS, certificates, domain renewal |
| AWS EC2, S3, IAM | Linux app host, private objects, short-lived identity | Security groups, federation, budget |
| FCM | Optional generic push notifications | Key, permission and device lifecycle |
| SBI UPI | Human confirmation of payments | Eligibility, reconciliation, refunds and ledger |
| JDK 21, Firestore emulator, Playwright, Supertest | Local testing only | Recreate clean fixtures |

Use company-owned accounts, two recovery custodians, separate named operators, MFA and quarterly access review. Keep the repository private. DEPENDENCIES.tsv is generated from the lock file. Retain licence notices and check any missing licences before distributing. Local product and hero scenes were generated for this implementation. Replace sample product photographs and identity with authorised catalogue material before commercial use. No GitHub remote or infrastructure has been created.
