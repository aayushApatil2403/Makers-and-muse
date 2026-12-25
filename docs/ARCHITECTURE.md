# Project blueprint

Independent makers show their stories, manage inventory and fulfil handmade orders. Customers discover gifts by occasion, style and budget, collect favourites, chat with artists, order and track delivery. Staff verify SBI credits. The operator resolves cases. See PROJECT_STATUS.md for coverage.

```mermaid
flowchart TD
 D[Hostinger DNS] --> H[Firebase Hosting]
 H --> W[React storefront and dashboards]
 M[Future Android and iOS] --> F[Firebase Auth and App Check]
 W --> F
 W --> A[Express API v1 on EC2]
 M --> A
 A -->|Verify| F
 A -->|Transactions| B[(Cloud Firestore)]
 A --> S[Private S3 media]
 A --> N[FCM]
 P[Payment desk] -->|Review SBI statement manually| A
 N --> W
 N --> M
```

Local development runs the same Express application with the Firestore emulator, synthetic identities and local WebP files. Hosted environments require separate projects, buckets, roles and allowed origins. Each production client shares one Firebase project and UID space. No mobile app is required now.

```mermaid
flowchart TD
 A[Discover work] --> B{Personalise?}
 B -->|Yes| C[Chat with artist]
 C --> D[Confirm listing and options]
 B -->|No| D
 D --> E[Save cart and address]
 E --> F[Server quote]
 F --> G[Reserve stock]
 G --> H[UPI and manual review]
 H --> I[Artist prepares and ships]
 I --> J[Buyer reviews]
```

## Decisions for the owner

Confirm the legal operator, business bank eligibility for marketplace collection and settlements, grievance contact, seller verification evidence and agreement, tax and invoice process, delivery zones, gift limits, cancellation deadlines, disputes, commission, discounts, packaging settlements, payout methods and retention. The test setting of 15% commission reflects the reference image. Local shipping is zero. Gift boxes use one artist, up to six items and ₹199/299/499 packaging. Discounts currently come from the platform. Confirm all prices before launch. Only reported chats are reviewable. Calls require a separate privacy and product decision. Legal drafts are in POLICIES.md.

## Operating model

Use locally installed Node, JDK, curl, Git and browser. Business-controlled accounts are required for Git hosting, Firebase and Google Cloud, AWS, Hostinger and SBI. Read COST_ESTIMATION.md before provisioning. Revisit the single server when CPU, request latency or memory become sustained problems. Move session-independent throttles and push handling to coordinated workers before adding replicas. Change list endpoints to cursor pagination and delta sync before reaching their limits.
