# Continuity and migration

```mermaid
flowchart TD
 A[Daily Firestore backup] --> C[Isolated recovery database]
 B[Versioned S3 objects] --> D[Private recovery bucket]
 C --> E[Check records and file links]
 D --> E
 E --> F{Orders, credits and roles match?}
 F -->|No| G[Keep recovery isolated and investigate]
 F -->|Yes| H[Owner approves controlled cutover]
```

Local test tests/recovery.test.js covers a small JSON-only fixture. It excludes Auth, full collections, timestamps of other types, rules, nested subcollections, encrypted objects and production restore time.

After explicit cost approval, use a dedicated backup operator. Review ops/staging-backups.sh. It defaults to listing schedules and has an explicit project match gate. Run in staging with gcloud installed and a separately approved service identity. Start with daily Firestore backups retained seven days if approved, versioned S3 and protected off-account exports. Schedule a second copy based on signed retention policy. Record timestamps, failed jobs and cost. Separately preserve Auth UID mappings, identity settings, FCM configuration, Git tags, rules and IAM history. Protect exports as confidential. Never commit keys or exports.

In a recovery drill, stop writers, record the incident window, restore to a new database, rebuild indexes and rules, restore media versions in isolation, reconnect a test application with a restricted identity and verify counts and hashes, especially orders, credits, inventory and ownership. Reconcile with SBI, replay deletion requests, test access denials and obtain approval before cutover. Measure recovery time and recoverable data loss. Roll back code if the new release fails. Never overwrite the sole working database.

For migration use a versioned export manifest, explicit field mapping and idempotent writes. Preserve UIDs, order IDs and credit digests. Dry-run in staging, compare counts, pause writers for the final delta and keep backward-compatible readers until acceptance. Verify a restorable backup and obtain permission before retiring any old field.
