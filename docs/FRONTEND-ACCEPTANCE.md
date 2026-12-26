# BIMKETHA frontend acceptance

Use `feature/v8.3-mobile-performance-stabilization` for the current frontend and [V8.3 verification](V8.3-MOBILE-PERFORMANCE-ACCEPTANCE.md). See the [workspace index](WORKSPACE-RULES.md) for rule coverage by ID. The earlier checkpoint is `feature/frontend-acceptance`. It builds on `feature/frontend-integration` and includes the following branches in order. Each row identifies the change since the preceding branch. All commands and examples use local, fictional records.

| Branch after `feature/` | What to exercise |
| --- | --- |
| warehouse-quality | In Procurement create a supplier and order. Receive the lot into a bin, inspect it and add pouches. In Packaging reserve a run, inspect it and release or reject it. |
| orders-rewards | Submit a transfer in the shop, ask for a reference correction in Orders, resubmit, approve, dispatch and record delivery proof. Request a return and inspect points before and after refund. |
| network-pos | Submit a partner application and approve it in Partners. Request stock at the outlet, quote, accept, dispatch and receive it. Open a cashier shift, hold a bill and test a split payment. |
| finance-controls | Submit a manual journal in Finance. Change the demo operator to review it. Inspect the trial balance, bank and cash movements and close a manual period. |
| workspace-flows | Search Workspaces, add an entry, move it through its workflow, review a request and inspect the audit log. Test a support ticket, opted-in campaign and published course quiz. |
| member-services | Issue a gift credit in Customers and redeem it at checkout. In the account, open a paid invoice, test a price alert, submit a sample ID and inspect device options. |
| lot-traceability | Release two lots with different dates. Check the earliest eligible expiry in Inventory, order reservations and a POS receipt. Test a refund, a recall and a local offline cash review. |
| people-payroll | In People & payroll hire a candidate, schedule attendance, request leave and switch reviewer. Submit a pay period to Finance, approve under a different operator and open the payslip. |
| customer-locales | Change customer language. Check role applications and the agent or franchise panel. A due refill appears on account opening. Collection adds to the bag for confirmation. |
| checkout-controls | Disable pickup in the editor and publish. Check it disappears at checkout. Cancel an unpaid order. Request cancellation of a paid order before dispatch, then approve the refund in Orders. |
| account-privacy | Download the member summary, inspect sign-ins and request account closure. Review it in Customers. Open orders prevent closure. Reopening preserves history. |
| admin-navigation | Press Ctrl+K or use Find. Locate an order, account, SKU, tool or module ID. Select a matching record or pin a workspace. |
| pos-display | Open a shift and choose Customer display in another tab of the same browser. Test a member credit sale and reversal. Check the customer display omits cashier and drawer data. |
| frontend-acceptance | Run the full Node and jsdom suite, type checking and Vite build. Use the viewport tool for visual checks. The Ubuntu sync script now targets the current frontend listed above. |

## Additional feature branches

Each branch includes its predecessors. The release branch contains all changes without requiring a merge into main.

| Branch after `feature/` | Verification |
| --- | --- |
| browser-journeys | Switch languages, reload the bag and follow a demo checkout to order review and dispatch. |
| finance-suite | Review an invoice and tax amount, allocate a partial payment, match a signed statement entry, record depreciation and compare a monthly budget. |
| automation-studio | Preview eligible records. A separate demo operator approves a rule version. Check one task per version and matching record. |
| decision-analytics | Compare demand forecasts and change price, lead time or growth. The dataset is the local sales history. |
| pos-operations | Install offline files, choose a roll width, practice a scan, open a shift and verify an offline cash receipt. |
| production-tools | Preview a label, inspect its lot QR and request a reprint with a reason. The print history records the request only. |
| workspace-workflows | Review the 310 task definitions, assigning an owner and checking the final evidence prompt. Test quote review, route planning and referral artwork. |
| react-shopping | Test multilingual search, quantities, removal, recipe filtering, shopping and the pantry checklist. Check shared TypeScript pricing, seasonal and recipe policies. |
| receipt-transfer | Export pending offline cash and import into a second local profile. Duplicate, mismatched and expired stock must fail as a group. |
| frontend-release | Verify order status changes in Delivery routes. Check all website editor sections and customer dialog entry points. |
| typed-store-core | Check typed catalog data, calendar boundaries, promotions, QR codes and local publishing. |
| react-studio | Navigate all 14 editor sections, change a field, inspect the preview and open a saved revision. |
| react-customer | Exercise the typed customer modules, React dialogs and refill quantity controls. |
| typed-offline | Build the typed worker and install the local POS and customer catalog files. |
| workspace-rules | Inspect decision inputs, correct a hold and advance a record with evidence. |
| workspace-actions | Link an open purchase, receive the goods and inspect the lot. Check duplicate action protection and task assignment. |
| customer-offline-navigation | Disconnect after saving the catalog and search inside the shop. |
| react-shop-events | Open preferences, add a product through the assistant and create a gift for a saved recipient. |
| react-storefront-views | Change language, check navigation and catalog, and open a dialog from the footer. |
| workspace-posting-checks | Check mismatched amounts, gram precision, stale balances, ticket replies and the 20 local actions. |
| static-build-cleanup | Verify a previous checkout with generated storefront scripts produces a clean distribution. |
| frontend-typed-release | Previous React and TypeScript release and workspace rule index. |
| device-theme | Check both clock boundaries outside Sri Lanka and switch between light, dark and automatic appearance without signing in. |
| garden-wildlife | Check the moving day and night scenes, scroll to the catalog and add an item. Check reduced motion. |
| garden-sound | Play the bundled audio. Change theme, mute, reload, and resume from the header. |
| customer-day-night | Test automatic sound changes at sunset, page restoration, and updating an earlier checkout. |
| garden-visitors | Check the kingfisher approaching and receding, the pair of parakeets, the sunbird and blossom, and the night insects. |
| garden-night-calls | Listen for crickets and the owl. Verify that its bill moves on close calls and rests on mute. |
| official-bimketha-logo | Check the supplied BIMKETHA seal, mobile header, package layouts, app icons, offline catalog, POS and editor. |
| transparent-bimketha-header | Check the transparent seal at the top of the page and on scroll in both themes, with and without reduced motion. |
| bim-ai-companion | Open BIM AI from the floating button, check sign-in and recommendations, switch languages, test reduced motion and turn the launcher off in the editor. |
| bim-ai-greetings | Check the wave and turn, read the bubble in all three languages, tap to chat, dismiss for the session and disable greetings in the editor. |
| category-availability | Pause a category, check filters, tour, search, bag, guides and sales, then re-enable it. Publish a new product while paused and check visibility on release. |
| visual-comparisons | Compare two tea samples, change sides, enlarge and close. Browse photos in all ten guides. Add and remove a labeled upload in Catalog. |
| product-buying-guides | Open the guide from Tea and a product, compare grades, review added colour, switch languages and browse all ten categories. Publish a pack grade and extra label checks, then turn off just one guide. |

## Offline handover

Use the production preview on localhost or HTTPS. Install the current release before disconnecting. Reinstall after updating the build. Only the static application files are included. Site data and uploaded images stay in the original browser.

1. Open a shift, enter `SKU-1` and press Enter. A keyboard scanner may supply the same input. Weights are entered manually. A physical drawer is simulated.
2. An offline sale requires cash, at most LKR 25,000 per receipt, no points and no discount. A device holds up to ten pending sales.
3. To keep the records on this device, reconnect and review the cash queue. A reversed sale requires individual review.
4. To demonstrate moving sales to another profile, export unreversed pending sales before local review. Use the same outlet, price list and compatible stock in the destination profile. Open **Receive cash sales from another browser**, select the file, verify the total and post. Posting writes inventory and finance entries in that browser on the import date. The original IDs are checked on repeated imports. Keep just one destination for consolidated reports.
5. After checking the result, review the source queue. Later reversals require separate reconciliation. Files are local demo data and carry no proof of origin. No unattended synchronization or automatic resolution across devices occurs.

## Coverage

Playwright runs the built frontend at 1440 × 900 in Chromium, 768 × 1024 in Firefox and 390 × 844 in mobile WebKit emulation. The suite runs 30 scenarios in each of the three configurations. Each workspace test visits all 310 definitions, opens each form, checks the inputs, action link and layout. Separate tests perform selected journeys, including the supplier action and correction of a held receivable.

The customer offline test saves a catalog, disconnects and searches through the shop navigation in all three browser engines. It also tests a disconnected reload of the standalone catalog in Chromium and Firefox. Direct disconnected reload in WebKit remains unverified. Use the in-shop offline link in that browser.

The Node suite has 95 tests, including loops for all 310 rules, negative inputs, transitions, stale data and local posting checks. These checks cover frontend behavior with fictional data. Real tax rules, pricing authority, limits and approval policies still require business review.

## Reproducible checks

Use Node 24 and npm. Run `npm ci --include=dev`, `npm test` and `npm run build` from the checkout. Start `npm run dev` and keep both pages on the same port and browser profile. Use a separate browser profile to start with an empty store. The demo code for a verification prompt is `246810`.

- The register tests cover field definitions, route selection, creation, workflow transitions and stale writes across all 310 definitions. React rendering checks cover these definitions and the 21 main admin routes. This verifies the shared workflows. Each entry still needs business-specific review against its detailed requirements.
- UI tests exercise account gating, registration codes, localized applications, pickup settings, checkout submission, review, dispatch, retry, workspace lookup, POS hold and resume, and the customer display. They run in jsdom. No real provider is contacted.
- The responsive tool at `/scripts/viewports.html` uses 360, 768 and 1280 CSS pixel frames. Compare the two reported widths after each view loads. Scrollbars can reduce both values. The browser spot check included the storefront, Tamil heading, admin overview, procurement, POS, workspaces, finance, orders and the recipe editor. This is a sample of layouts in Chromium.
- The stock checks use a simulated opening quantity of 40 units per HQ SKU. Batch issues prefer earlier expiries. Untraced opening stock and prior adjustments use the catalog lot. A recall conservatively blocks the entire SKU. Retail stock transfers preserve allocated lots.
- The local workspace uses one storage write for grouped operations. It cannot guarantee multi-device exclusion. An operations checkpoint omits sign-in sessions, uploaded files and store release history. The editor retains the most recent 15 published revisions. Large images or many records may exhaust browser storage.

## Decisions to validate

Defaults are for demonstration. The initial rules award one loyalty point per LKR 100 and 50 referral points on an eligible first order of at least LKR 1,000. The sample agent rate is 5%. Change these in Rewards & payouts for subsequent orders. Trade requests start at 10 units. Offline POS accepts cash up to LKR 25,000 per receipt, queues up to 10 unreviewed receipts, and disables discounts and point redemption. This requires an already open counter. A local review records reconciliation without contacting a server.

Head office demo payroll uses days marked present, a daily rate and manual adjustments. Finance posts approved net payroll to expenses and bank. Franchise cashiers are separate. The model omits statutory payroll rules, production tax calculations, signed franchise terms and audited inventory valuation.

## Remaining boundaries

- This build is frontend-only. Identities, social sign-in, OTP, recovery, device sessions, approvals and verification use browser data. The admin URL is open to anyone who can reach it. Use sample values only.
- Payments, transfers, courier updates, rewards, messaging, tracking and refills require local actions. Rules evaluate while administration is open. Real payments, outbound messages and external scheduling require services. The assistant uses local rules and the forecasting tools compare statistical models on local sales data.
- All 310 entries have typed rules and shared workflow components. Local lookups are available for 36 IDs and explicit operational actions for 20. Some IDs support both. The remaining screens record outcomes, evidence and tasks. Completing the register alone leaves inventory and accounts unchanged. Finance is a local demonstration with manual review and statement matching by exact reference and amount. It does not implement statutory accounting or bank integrations.
- The app uses React and strict TypeScript. Some storefront and editor controls use typed HTML templates, browser APIs and DOM updates. Local storage is still read directly by several features. Some validation messages and user-authored content may appear in English.
- Full accessibility conformance, physical devices, native Safari, every browser and operating system combination, every business combination and real multi-user concurrency have not been certified. No backend, deployment or default-branch merge is part of this iteration.
