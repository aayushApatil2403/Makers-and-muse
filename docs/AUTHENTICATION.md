# Sign-in and permissions

```mermaid
flowchart TD
 A[Google or email and password] --> B{Verified email?}
 B -->|No| C[Open verification email and sign back in]
 C --> B
 B -->|Yes| D{Linked phone?}
 D -->|No| E[Consent and SMS challenge]
 E --> F[Link to same UID]
 D -->|Yes| G[Request API session]
 F --> G
 G --> H[Verify App Check and nonrevoked ID token]
 H --> I{Staff role?}
 I -->|Yes| J[Require recent MFA]
 I -->|No| K[Check ownership]
 J --> K
```

In cloud mode register with an email, confirm it, then sign in. Use Forgot password to request a reset email. A phone challenge links to the current Firebase account. Never sign in separately by phone. A collision must be resolved by proving original credentials. Do not combine UIDs by matching an email string. Full Google/password linking remains open. In Settings, hosted email changes send a verification link. New Indian phone numbers require an SMS code. Sign in again when Firebase requires recent authentication. Verify these flows in staging, including MFA and recovery.

Staff bootstrap for a staging project only after approval: create an ordinary account, verify email and phone, use Account → Set up authenticator, and confirm a subsequent TOTP sign-in. A trusted project owner checks the UID in Firebase Authentication and assigns role admin or finance to that existing Firestore users document through controlled privileged access. Record the reason, reviewer and time. Sign in again. Role changes have no self-service API. Never confer staff roles based on an email domain. Staff authentication expires after one hour in this API. Test recovery with two custodians and revoke refresh tokens for lost devices using Admin SDK. Local accounts exercise authorisation only.

## Local simulation

Choosing a new persona opens its sign-in page. The displayed password MuseDemo2026 is shared by all fictional accounts. The local API still accepts fixture bearer IDs for tests. Keep it on loopback. Editing a demo email or phone changes the sample profile only. In hosted mode Firebase owns those fields and the API determines roles from the signed-in UID.
