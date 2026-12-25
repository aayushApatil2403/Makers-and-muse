# Makers & Muse · 0.1.0

A local working release of the handmade marketplace. Built 18 December 2026. **NO-GO for commercial launch.** Use fictional information only.

Start with the [team handoff](docs/PROJECT_STATUS.md) for what works, what changed and what still blocks launch. The [developer map](docs/FOLDER_STRUCTURE.md) points to the files for each feature.

1. Install Node.js 24, JDK 21 and curl. Extract this entire folder. Open a terminal inside the folder containing package.json.
2. Run `npm ci` once, then `npm run dev`. The first run downloads a checksum-verified Firestore emulator. Open http://127.0.0.1:4100 in Chrome or Edge. Keep the terminal open.
3. The demo starts with fictional records. Use **All pages** in the local top bar to open a page as Visitor, Customer, Artist, Admin or Finance. Switching reloads the page and discards unsaved forms. **Play logo** opens the animation with a Replay button. For the full checkout exercise, choose Customer → Cart. Remove the sample mug, then select Shop → Floral Painting → Add to Cart. Save a fictional address at checkout. Use 123456789123 as a sample reference.
4. Sign out through the person icon. Choose Admin → Payments. Search for 123456789123. During this simulation only, match the sample reference, ₹2,499 and a test note. Confirm. Change accounts to Artist → Orders and expand the order.
5. Stop with Ctrl+C. Local Firestore starts fresh each run. Uploaded local media remains in data/. Keep that directory private.

See [setup](docs/SETUP_GUIDE.md), [blueprint](docs/ARCHITECTURE.md), [progress](docs/PROJECT_STATUS.md), [test results](docs/TESTING_REPORT.md), [security assessment](docs/SECURITY.md), [costs](docs/COST_ESTIMATION.md) and [launch decision](docs/READINESS.md). The API, mobile contract, legal drafts, infrastructure samples and operational instructions are in docs/ and ops/. The owner brief governs future work. This package has no business credentials.

## Explore the demo

Choose a role in All pages and enter the displayed demo password **MuseDemo2026**. Changing accounts requires signing in again. The password only simulates a login on your computer. Never enter real credentials or personal information. Admin, Artist and Finance open directly in their work areas. Select the logo to return to your role’s starting page. Use All pages → Visitor for public browsing or Customer for shopping.

- **Admin** can approve Mira Rao and the Dusk by the Sea listing, review the delivery complaint and investigate a refund request.
- **Finance** can filter Payments to Review. For fictional order MM1007 enter 880000001007, ₹699 and a test note to confirm the simulated credit.
- **Artist** can then see MM1007 in Orders, check the Earnings breakdown or answer Sneha’s custom request.
- **Settings** lets each demo account edit its name, email, phone with country code and one saved address. Chat accepts single-frame JPEG, PNG and WebP images up to 5 MiB and 16 megapixels each.
- **Customer** can inspect tracking under My orders, try MUSE10 on the sample cart or open the Reading corner moodboard under Wishlist.

All sample changes last for this emulator session. Restarting the local server restores the original examples. No real payment is made.
