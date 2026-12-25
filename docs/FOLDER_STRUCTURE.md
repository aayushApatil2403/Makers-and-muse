# Developer map

| Files | Responsibility | Modify and verify |
|---|---|---|
| web/main.jsx, style.css, index.html | Shopping, forms, dashboard entry, gift choices, account | Keep labels and responsive grids. Test long names and small widths. |
| web/Studio.jsx | Artist, admin and messaging views | Match API projections. Test with two distinct users. |
| web/client.js, public/push.js | Sign-in, tokens, requests, notifications | Re-test sign-in, denied permission and logout on shared devices. |
| api/main.js, store.js | Routes, request limits, identity, permissions and transaction helpers | Extend strict schemas. Check 401, 403, 409 and invalid requests. |
| api/market.js | Customer state, artist approval, catalog, reviews display, support, chat | Keep private fields out of public responses. Add ownership tests before expanding roles. |
| api/orders.js | Paise calculations, order reservation, verification, delivery and review | Re-run concurrent and duplicate tests for every financial change. |
| api/uploads.js, updates.js | File processing, short-lived access, chat updates and optional push | Re-test revoked permissions and subscriber cleanup. |
| api/seed.js, ops/local.js | Synthetic users, Java startup and emulator lifecycle | Keep local fixtures isolated. Check startup safeguards. |
| tests/, .github/workflows/ | API, database rules, Chromium and CI | Run from repository root. Review failures before merge. |
| ops/, firebase.json, firestore.* | Infrastructure templates | Validate origin, paths, service identity and CSP in staging. |

See TROUBLESHOOTING.md for symptom-based checks. Important data is server-side. Browser-only selections such as the current gift draft are transient until ordered.

The local page menu lives in web/Preview.jsx. Keep its links in sync with web/main.jsx and web/Studio.jsx. Only local mode renders the demo account switcher. The header uses web/public/mam-animated.svg, which respects reduced motion. The static mark is web/public/mam.svg. A looping GIF is in previews/Makers-and-Muse.gif.

The logo loader starts in web/index.html. web/Loading.jsx keeps the same screen visible across overlapping operations. web/loading.css provides motion and a reduced-motion variant. Keep background polling outside the loader.

web/Profile.jsx renders saved settings. web/client.js handles hosted verification. The contact fields on local demo users are fictional. api/market.js restricts their writes to local mode.
