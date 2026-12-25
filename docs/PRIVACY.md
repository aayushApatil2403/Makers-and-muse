# Data register and privacy review

| Purpose | Information | Access and location |
|---|---|---|
| Sign-in and abuse protection | UID, verified email, mobile, device attestation | Firebase Auth, Google reCAPTCHA and App Check |
| Shopping and delivery | Profile, purchases, interests, address and contact | Express on EC2, Firestore, assigned artist for delivery and authorised operations |
| Payment reconciliation | Order, amount, UTR, review and credit | Firestore, restricted payment team and SBI statement reviewed separately |
| Artist moderation and communication | Portfolio, seller bio, messages, product and chat images | Firestore, S3, conversation participants, authorised reported-chat review |
| Notifications | FCM registration token and generic update | Google FCM and browser push providers if enabled |
| Hosting | IP and technical request metadata | Firebase Hosting, AWS and DNS provider infrastructure |

Production locations must be recorded after selection. Mumbai is a candidate for AWS and Firestore. Google identity, abuse prevention, push, DNS and subprocessors may involve other regions. Review vendor terms and data flows with counsel. Avoid identifiers in URLs except opaque resource keys. No advertising analytics or optional marketing is enabled.

Proposed operational retention, subject to counsel and any applicable hold or statutory minimum: discard unlinked files after 24 hours, remove obsolete registration tokens within 30 days, delete resolved routine chat 90 days after closure, remove archived seller proof 30 days after decision where allowed. Keep backups and log retention aligned with incident and legal obligations. Establish an accountant-approved schedule for orders, invoices, credits and disputes. Automating this schedule is pending. On a valid request verify identity, check legal holds, correct applicable data or delete Auth, profile, device, media and nested records, pseudonymise retained records, record the decision and reapply deletions after restore. Test with synthetic data before enabling.

## Indian legal review as of 18 December 2026

The November 2025 DPDP commencement notification phases Act provisions. Rules 1, 2 and 17–21 begin on publication, rule 4 one year later, and rules 3, 5–16, 22 and 23 eighteen months after publication. Plan for the May 2027 stage. Confirm dates, corrigenda and applicability at launch. Obtain professional advice on lawful collection, consent records and withdrawal, children, international processing, grievance escalation, security incidents, deletion and processor contracts. Check applicable e-commerce entity status, seller disclosures, consumer rights, tax, invoicing and payment handling before transacting. Do not treat a personal bank account as authorised for third-party collections without bank and legal confirmation.

Official references
- [DPDP commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)
- [DPDP Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)
- [Department of Consumer Affairs, E-Commerce Rules and amendments](https://consumeraffairs.gov.in/index.php/pages/consumer-protection-acts)
