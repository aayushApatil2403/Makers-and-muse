# Maintenance runbook

Daily: reconcile credits and refunds, inspect reservations, failed orders and disputes, check backup status and investigate unusual SMS or request volume. Keep personal information out of logs.

Weekly: review account recovery, unresolved seller applications, security alerts, rate limits and cloud costs. Check certificate expiry, OS security updates and dependency advisories. Work on a Git branch. Run npm ci, npm audit and npm run browser before merging. Examine lockfile and public data changes.

Monthly: audit staff accounts, buckets, app identities and billing permissions. Rotate compromised credentials immediately, document every incident, stop affected workflows, preserve evidence and involve qualified counsel to determine notification duties. Rehearse restoration quarterly and before major migrations.

Before any release verify the exact Git tag, clean tests, staging acceptance, monitoring and data recovery. Record rollback owner. Set alert thresholds for elevated 5xx, denied sign-ins, unusually many SMS sends, storage growth and failed backups. Configure these in the actual cloud accounts with approval. This document creates no recurring jobs.
