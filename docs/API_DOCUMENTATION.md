# Integration guide

The local base URL is http://127.0.0.1:4100/api/v1. See openapi.json for JSON command schemas, also available from GET /openapi.json. A failure is an HTTP status and normally a JSON message. Handle 400 validation, 401 sign-in, 403 access, 409 refresh or duplicate, 413 size, 415 media and 429 cooldown. Never blindly retry a review, shipment or inventory change.

GET /config returns a public Firebase web configuration or the local indicator. GET /catalog returns products, artists and reviews. GET /media/{product}/{key} streams an approved image. Protected endpoints use Authorization Bearer with a current Firebase ID token and X-Firebase-AppCheck with its app attestation. The server enforces UID, role, suspension and verified identities.

Example local command, from another PowerShell window while the local server runs
```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:4100/api/v1/state -Headers @{Authorization='Bearer customer'} -ContentType 'application/json' -Body '{}'
```

State includes user, orders, chats, notices and role-specific queues. For the initial sample customer, POST /account with {"version":0,"cart":[{"id":"item0","qty":1}]} returns {}. Reload state to see version 1. POST /quote with {} yields subtotal 249900 and total 249900 in local paise. Save address before POST /orders with {"version":2,"total":249900,"requestId":"193e6736-0055-402b-9a9a-8591659c4929"}. Response holds an id string. Use that id in payment and claim commands. State projections depend on role.

Protected additional routes outside generated command schemas

- POST /upload/product, /upload/proof or /upload/chat?chat=ID. Send raw JPEG, WebP or PNG up to 5 MiB. Response contains id. GET /files/{key} returns an authorised local image or an expiring HTTPS URL.
- GET /watch/{chat}?after=TIME waits for a change or 24 seconds. Read the thread on changed time. Staff review is logged through /thread. POST /device takes token and enabled boolean for configured FCM.
- Every JSON action uses POST including state. The aggregate state and catalog endpoints cap individual list queries at 150 and thread history at 60. The schema covers JSON command inputs. Full typed responses, older history and paging outside Payments are pending.

## Staff payment pages

POST /payments accepts {} for the first page, newest order first. Optionally pass status (review, awaiting, rejected, paid, cancelled or refunded) for a single queue ordered by document ID. Use the returned next value as after on the next call with the same filter. Stop at null. Each response contains orders (up to 50) and next. Changing the filter starts a fresh query. A page reads up to 51 documents plus a cursor lookup for unfiltered continuation. Refresh from the start after a decision or to find new entries.

Administrators receive order records. Finance receives id, status, total, time and utr when present. Other roles receive 403. The original /state response remains compatible.

## Account and media updates

POST /account accepts the current version, optional name and one address (10–400 characters or an empty string to remove it). Existing orders keep the original snapshot. The checked-in specification describes hosted inputs. Only local mode accepts sample email and phone fields and exposes POST /demo-login for the persona and demo password. Hosted contact changes use Firebase Auth.

Chat uploads must match the declared JPEG, PNG or WebP format and have a single frame. Limit each upload to 5 MiB (5,242,880 bytes) and 16 million pixels. Oversized requests return 413. Unsupported content returns 415. This is a per-image limit. There is no cumulative storage quota.
