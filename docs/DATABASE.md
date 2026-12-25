# Data contract · v1

All records use an opaque document ID or Firebase UID. The API alone accesses Firestore through its workload identity. All client paths are denied, including staff. Denormalised snapshots preserve order history. Only expose the fields needed in each response.

| Collection | Fields and relationships | Access |
|---|---|---|
|users|UID, name, role, blocked, address, cart, wish, boards, following, holds, created, version|self, protected fields restricted to operator|
|artists|UID, name, bio, status, proof and submission time when present|public approved profile only, applicant and admin review proof|
|products|id, owner UID, name, category, style, price in paise, stock, image, status|public approved projection, owning artist submits, admin moderates|
|orders|id, buyer UID, seller UID list, address snapshot, lines, fulfilments, totals, timestamps, status|buyer, admin and scoped paid seller lines|
|claims, credits|UTR digest as ID, order, plus amount, by and time for credits|server-managed during payment decisions|
|events|actor, action, target, time and action-specific details|admin and restricted finance history|
|chats|members, names, blocked, unread, reported, latest custom request and stage, time|participants and reported-case review|
|chats/{chat}/messages|request UUID, sender, text, optional file, custom flag, time|participants and reported-case text review|
|devices|token digest as ID, token, owner, time|server-managed push registrations|
|files|owner, purpose, storage key|uploader and authorised recipients|
|reviews|digest of order and product as ID, product, stars, text, time|public after verified delivery|
|coupons|code, percent, expires, active|admin manages, server applies|
|notices|owner, text, time|recipient|
|tickets|owner, kind, target, status, time, optional text and result|owner and admin|

The submitted UTR also appears on the order itself. Buyer and seller views omit it. Staff Payments reads orders in pages using existing indexes. There is no separate requests collection.

Use single-field indexing for status, owner, buyer, participant array and chat. Exclude large embedded values from indexing. API uses point reads plus limited single-field queries, the API sorts many lists after limiting the returned window. Transactions read before writing. All monetary arithmetic in integer paise. Reject stale account edits using version. Order retry identity is scoped to the buyer. Approval claims the bank reference once. Direct SDK reads by future apps require a separate permissions review.

```mermaid
erDiagram
 USERS ||--o| ARTISTS : applies
 ARTISTS ||--o{ PRODUCTS : owns
 USERS ||--o{ ORDERS : places
 ORDERS ||--o{ EVENTS : records
 ORDERS ||--o| CREDITS : reconciles
 USERS }o--o{ CHATS : participates
 CHATS ||--o{ MESSAGES : contains
```
