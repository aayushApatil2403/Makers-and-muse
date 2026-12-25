# Cloud handover · blocked pending approval

Deployment and real payments require the owner's separate written approval. Keep DNS, credentials and billing under the owner's control. Treat the commands below as staging preparation. Use no production identities, records or credentials in staging.

```mermaid
flowchart TD
 A[Reviewed private Git commit] --> B[CI and local tests]
 B --> C{Budget and staging approved?}
 C -->|Yes| D[Isolated staging]
 C -->|No| E[Local only]
 D --> F[Cloud and recovery checks]
 F --> G{Legal, security and owner sign-off?}
 G -->|Yes| H[Release tagged build]
 G -->|No| I[Resolve blockers]
```

1. After cost approval, use Firebase Console → Add project and create a staging-only project with analytics disabled. Project settings → Your apps → Web. Keep its public JSON separate from credentials. Authentication → Sign-in method → enable email/password, Google and phone. Enable email enumeration protection, quotas, India-only SMS region and strong passwords. Register authorised staging domains and billing alerts. Configure Identity Platform for TOTP and App Check for the web app with reCAPTCHA Enterprise. Test using fictional phone numbers first. Set the VAPID public key only if using push. Set cross-domain Google sign-in redirect behaviour according to Firebase documentation.
2. Firestore Database → Create database → select approved region and production security mode. Deploy rules and field overrides to the isolated project only. With Firebase CLI installed in a trusted admin environment, run `firebase deploy --only firestore:rules,firestore:indexes --project "$STAGING_PROJECT"` from the repository root after review. Confirm direct access fails. Never distribute Admin credentials. Configure workload identity federation from the named EC2 role to a dedicated Google service account with database read/write, Firebase Auth lookup, App Check verification and messaging permissions as needed. Validate every permission and remove unused grants.
3. AWS Console → S3 → Create bucket. Select the approved region, block all public access, enforce encryption and TLS, disable ACLs, enable versioning and set reviewed lifecycle policies. Replace REPLACE_BUCKET in ops/s3-access.json before attaching the object-only policy to the server role. Test private images including expiring links. Configure budget, anomaly and access alerts. Require MFA and lock away root recovery material.
4. EC2 → Launch instance after approval. Use a patched Ubuntu LTS image, encrypted disk, IMDSv2 required and least-privilege role. Permit only HTTPS from intended clients, no public SSH, database or 4100. Use Systems Manager Session Manager for maintenance. Configure managed OS updates. Establish an approved staging hostname and valid TLS certificate. Plan certificate renewal and monitoring. Use an ingress firewall or rate limits above Express. Require HTTPS for every public host.
5. On that isolated Linux instance install Node 24 system-wide at /usr/bin/node and Nginx. Provision the unprivileged muse account and read-only release files under /srv/muse/current. Put the reviewed configuration into /etc/muse/server.env using a protected mechanism, root mode 0600. Use APP_ENV=staging and LAUNCH_APPROVED=no. Set ORIGIN to the exact web origin without trailing slash. Use a nonpayable synthetic UPI identifier in staging. GOOGLE_APPLICATION_CREDENTIALS points to federation configuration outside the repo. The API uses loopback only.
6. From /srv/muse/current install `npm ci --omit=dev`. Review and install ops/muse.service and the hostname-adjusted ops/nginx.conf. In Linux use `sudo systemctl daemon-reload`, `sudo systemctl start muse`, `sudo nginx -t` and, only if valid, `sudo systemctl reload nginx`. Confirm `curl -f http://127.0.0.1:4100/api/v1/catalog` returns JSON. Verify public connection separately, including private response cache headers and CSP.
7. In a clean build directory set VITE_API to the full HTTPS API URL including /api/v1. Replace api.example.invalid in firebase.json with the exact authorised origin and use sibling domains for the same-site policy. Run npm ci and npm run build. Firebase Hosting uses web/dist. Before any publication get explicit approval and confirm the staging project and allowed domains. Hosting and DNS publication remain pending. Test App Check, OAuth, reCAPTCHA, push and CORS on physical browsers before expanding CSP.
8. Stop on any failed test. Roll back by switching the Linux release symlink back to the prior signed commit and restarting muse, then select the prior Firebase Hosting release. Keep rules and schema compatible. If data changed, follow BACKUP_RECOVERY.md. Approval to publish a site is separate from authorization to take money.

The samples require validation with the business's actual region, hostname, IAM, account, service versions and monthly budget. They have not run in AWS.
