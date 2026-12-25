# Mobile contract

Register iOS and Android apps in the matching Firebase project for each environment. Keep production identity providers and UIDs. Use the platform Firebase SDK to sign in, link a missing phone credential to the existing user, obtain fresh ID and App Check tokens, and send both to the versioned API over HTTPS. Configure platform attestation and FCM separately. Never embed a service account. Clear private caches and unregister push on logout.

```mermaid
sequenceDiagram
 participant W as Web
 participant A as API v1
 participant D as Firestore
 participant M as Mobile
 W->>A: Save cart with version 4
 A->>D: Commit version 5
 M->>A: Read state
 A->>D: Read same UID
 A-->>M: Cart version 5
 M->>A: Stale change from version 4
 A-->>M: 409 refresh before retry
```

Refresh state on foreground, after orders and after a conflict. Show users conflicting item changes before resubmitting. Retain the same random UUID and exact payload when retrying an uncertain order or message. File URLs expire after 60 seconds. Re-request after access checks. Maintain additive response fields in v1. Introduce breaking changes under v2, run both until app adoption, and compare saved v1 examples in CI. A native client, cross-device background merge and offline replay remain untested.
