# Monthly planning model in INR · 18 December 2026

Local build and tests use no paid cloud resources. Existing domain purchase is a sunk cost. Check Hostinger → Billing → Subscriptions for actual renewal and taxes. Allow ₹800–2,000 per year as an unverified domain reserve. Setup labour and legal review require separate quotes.

Illustrative USD conversion ₹90 plus applicable taxes and fees. Thirty evenly distributed days, one Indian SMS per verification. First ten SMS per day free, then $0.07 per send. The real bill counts sends, including retries. Blaze billing is required. Extra SMS ≈ ₹6.30 each at this assumed conversion. Bursts use fewer daily allowances. AWS credits are excluded. The free plan ends at exhaustion of credits or six months, whichever is earlier.

| Monthly allowance | Small | Medium | Growing |
|---|---:|---:|---:|
| Example visits | 3,000 | 30,000 | 150,000 |
| SMS sent | 300 | 1,500 | 6,000 |
| SMS expense | 0 | 7,560 | 35,910 |
| EC2, disk and public IPv4 | 1,400 | 2,800 | 6,000 |
| Firestore and hosting | 100 | 800 | 3,000 |
| S3 objects and network | 100 | 700 | 3,000 |
| Backups and monitoring | 250 | 750 | 2,000 |
| Total before tax and labour | 1,850 | 12,610 | 49,910 |

Non-SMS rows are planning reserves, not quotes. Example for a small host at assumed $0.014/hour for 730 hours plus $0.005/hour for one public IPv4 and $1.50 disk = ₹1,383.30. Check actual Linux Mumbai instance and transfer rates, snapshots, CPU credits and taxes in AWS Calculator. Assume 2/15/60 GB stored media and 5/50/250 GB media delivery. Size monitoring after measuring queries. The aggregate state and catalog reads can be expensive. At 150 product reads per load, around 334 loads already cross 50,000 reads in a day. Firestore Standard default free quotas include 1 GiB stored, 50k daily reads and 20k daily writes. Hosting's Blaze free data-transfer allowance is 360 MB/day. Recheck App Check, reCAPTCHA, Identity Platform usage and AWS to Google transfer. Authentication email uses Firebase allowances, no separate email vendor budgeted. Maintenance example at ₹800/hour for 4, 10 or 20 hours adds ₹3,200, ₹8,000 or ₹16,000 monthly. Obtain actual quotes. Shipping, bank fees, returns, GST and seller payouts excluded.

Before spending, establish Google and AWS alerts at 50%, 80% and 100% of the approved budget. Alerts do not cap billing. Restrict SMS regions, monitor spikes and revoke abused credentials.

[SMS](https://cloud.google.com/identity-platform/pricing) · [Firebase](https://firebase.google.com/pricing) · [Phone limits](https://firebase.google.com/docs/auth/limits) · [AWS free plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html) · [EC2](https://aws.amazon.com/ec2/pricing/on-demand/) · [IPv4](https://aws.amazon.com/vpc/pricing/) · [S3](https://aws.amazon.com/s3/pricing/) · [AWS Calculator](https://calculator.aws/)
