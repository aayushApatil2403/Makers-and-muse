# Production decision · NO-GO

This build supports local development and evaluation with fictional records. The operator must complete the following gates before commercial use.

1. Resolve high-risk entries in SECURITY.md, especially payment exceptions, staff controls, open inventory holds, complete financial queues and least-privilege infrastructure. Run a full OWASP ASVS Level 2 review of the resulting release and close every high or critical finding.
2. Confirm bank approval for collecting funds for multiple sellers, legal and tax status, invoices, returns, seller agreements, delivery duties, grievance handling, data retention, policy text, packaging and payout rules.
3. Configure separately owned staging resources only after budget approval. Test cloud sign-in and abuse controls, storage, DNS/TLS, App Check, browser policies, push, logging and rollback. Restore an actual backup and reconcile it. Record results.
4. Finish incomplete product workflows, remove sample catalogue visuals from live shopping, complete mobile browser, accessibility and load testing, and verify all actions with fresh users and full-size data.
5. Obtain explicit owner approvals for paid resources, DNS, live publication and actual transactions. Production startup is gated by LAUNCH_APPROVED. Never change this flag until the release is approved.

An absent configuration is an unverified dependency. No commercial security certification is asserted.
