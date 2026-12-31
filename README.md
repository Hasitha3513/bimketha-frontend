# BIMKETHA frontend

## D08 · Refund settings

Use the API build with backend 0.44.0 and migration 0035. Open Staff & approvals → Refund settings or `/admin.html?access&outlet=hq#refund-policy`. A Business Owner can enable reviewed POS exchanges and store credit independently. An independent administrator approves each revision. Earlier policies retain preview behavior until a new revision enables posting.

1. Sign into the register online and open a shift. Open the original receipt, select Exchange or return, choose quantities and an optional replacement. Confirm inspection before restocking. Otherwise goods enter quarantine.
2. A different reviewer checks the original credit, replacement total, collection or refund split. Approval reserves replacement stock for 15 minutes. Reject and request again after expiry.
3. Store credit requires the member linked to the original sale. That member opens Store credit in the storefront and accepts the specific amount. Staff can reject the request and submit a tender refund instead.
4. Confirm any cash difference and evidence reference in Reviews. Post once before handover. Check the issued items, drawer, rewards and member credit. Subsequent returns use remaining units of the original receipt.
5. To spend credit, the member authorizes the exact amount in Store credit. Look up the member under Member and points, select Store credit and enter that amount and the single-use code within 10 minutes. Pay any remainder in cash.

## D06 · Delivery and returns

Use `npm run build:api` with backend 0.42.0. From Staff & approvals choose **Delivery & returns** or open `/operations.html?delivery&outlet=hq#delivery-policy`. Substitute the assigned outlet. Register enabled zones and couriers in Delivery settings first.

The Business Owner selects routes, checks prices, sets return terms, reviews all three customer messages and enters a reason. A different Business Owner or Super Admin reviews and approves the revision. Leaving all zones unchecked pauses home delivery after approval. To change settings again, edit the current terms or load a revision and submit it for review. Only new quotes use the change.

Select a saved address, zone, optional COD and any required time slot in the bag. Review shipping, COD and delivery terms before checkout. Confirm cash on handover for COD. Use order history to request cancellation or submit a return with an evidence reference. The delivery desk handles inspection and approval.

## D10 · Roles and permissions

Use `npm run build:api` with API 0.40.0 and migration 0034. Open Operations → Staff & approvals, or `/admin.html?access&outlet=hq`. The selected outlet needs two distinct, verified administrators provisioned by the backend operator. Existing managers retain staff access without automatic promotion.

An owner or super admin selects a profile, changes its function in each area, checks individual actions, enters a reason and submits for review. A different administrator approves the pending revision. Use the approved revision list to prepare a rollback for independent review. Staff assigned several roles can select one at a time under Active role. Switching affects all sessions at that outlet. The API rechecks authorization for each protected operation.

Set seven per-transaction limits under Approval limits. Zero blocks approval, Unlimited removes the amount cap. The feature permission and independent approval rules still apply. Under Outlet access, enter a decision reason to change a staff member’s shift window, POS device or storage bins. Empty fields leave that dimension unrestricted. A bin list disables outlet-wide workflows including POS. Only the Business Owner can unlock sensitive Super Admin access for up to 60 minutes or lock it early. Reload after another administrator changes access.

The paired backend includes `tests/browser_d10.mjs` and setup instructions in `resource/d10.md`. Use the API build for these checks. Demo staff selectors do not grant server access.

## Delivery and collection · 08.02–08.04

Build with `npm run build:api` for API 0.26.0 and Alembic 0029. Open Operations → Delivery desk or `/operations.html?delivery&outlet=hq`. Managers configure courier costs, locality names, delivery fees and active order limits. For another collection desk, create a site at the destination using the source code and a link at the source using the destination code. Use Staff & approvals to grant driver access.

Choose a saved address to see matching zones, then review the fee. Cash on handover is available for home delivery and local collection. Remote collection uses prepayment. Record proof and the exact cash amount at handover. A different operator settles the cash into their own open source POS drawer. Failed or uncollected orders require return inspection, separate approval and posting. Refresh the desk after changes by another user.

All settings and tenders are sandbox values. Tracking uses staff milestones. The paired browser journey lives in the backend at `tests/browser_delivery.mjs`.

## Supply desk · 07.03–07.06

Build with `npm run build:api` against FastAPI 0.25.0 and Alembic 0028. Use Operations → Supply desk or `/operations.html?supply&outlet=hq`. Sign in with an active test grant. Enter a reason for each command and refresh when another session acts.

Register suppliers and bins, compare quotes for the same request, and have a different manager or reviewer issue the selected PO. Receive the full lot into inspection. Another reviewer accepts or rejects it. Return unused bulk in grams. Reserve pouches and the published pack weight including rejects and waste. Managers schedule warehouse staff in Sri Lanka time using minutes from midnight. Record actual labour before submitting for independent QC.

Check lot balances before and after counts, damage, transfers and reservations. A held, expired or recalled batch cannot produce a new label. Each label request records the layout and quantity before the browser print dialog. The QR links to the limited public passport. Use only fictional supplier and batch details. The paired tests in the backend include `tests/browser_supply.mjs`.

## Sandbox payments and finance · 06.03–06.07

Use `npm run build:api` with API 0.24.0 and Alembic 0027. A pending order accepts sandbox success or decline, a cash review request, or an uppercase transfer reference with a sample slip note and receipt total. Use a fresh reference after rejection. Refresh payment after staff posting. Select a line and unit count for a partial credit before picking, leaving at least one pack. Full refunds settle the remaining balance. Use the return workflow after handover.

Open Operations → Finance desk (`/operations.html?finance&outlet=hq`). Managers and reviewers enter a reason before reviewing, posting or reconciling. Compare a bank entry against the original transfer. A different operator resolves a variance. Managers can count web cash, inspect audit history, propose a close or reverse a closed manual journal. Another reviewer checks the proposal before a manager posts it. Refresh after actions in another session. A changed ledger needs a fresh close proposal.

Use synthetic data only. The desk uses the paired API and leaves the standalone demo books separate. The backend runs the paired journey in `tests/browser_finance.mjs`.

## Checkout and order center · 05.04–05.06

Build with `npm run build:api` against API 0.23.0 and Alembic 0026. Open the storefront bag to review availability, bag version, packaging and quote validity. Send as a gift applies one design and recipient to the current bag. The package count divides the existing units. To reuse a collected gift, follow Review collected gift in the community view while that bag version is still current. Use synthetic addresses and gift messages.

Order timeline in My account shows payment and fulfillment history. Managers and reviewers can use `/operations.html?orders&outlet=hq` to filter by queue or order ID. Staff review notes are internal. Resolving a flag leaves stock, payment and delivery unchanged.

## Customer account and rewards · 04.03–04.06

Customer accounts were introduced with API 0.22.0 and Alembic 0025. Sign in and open My account at `/?account&outlet=hq`. The bag contains address management. Order rows include available tracking and test invoices. The dashboard links to support, email settings and the partner ledger. Product history, stock alerts and personalized offers start disabled. Refresh the account after a change on another device.

Staff can open Membership review from the operations workspace. A manager proposes credit for another member. A separate reviewer approves and posts. Wallet, voucher and gift card redemptions are sandbox ledger entries. They do not transfer money or reduce checkout totals. Partner applications require separate agreements. Use only synthetic data.

## Catalog and publishing · 03.04–03.07

Catalog support was introduced with API 0.21.0 and Alembic 0024. Use a separate HTTPS sandbox origin for `dist-api` and serve the API under `/api/v1`. The legacy demo build keeps its own data and navigation.

- Use `/?outlet=hq`, `/?shop=1&outlet=hq` and `/?offers=1&outlet=hq` for published records. Locale is en, si or ta. Legacy product and category paths need the API shell fallback or paired FastAPI redirects.
- Open `/admin.html?catalog&outlet=hq` with an active manager or editor grant. Enter a reason before writing. Maintain categories and packs, upload an image, schedule discounts, save a draft and explicitly publish. A revision loaded from history must be saved again. Old product slugs are reserved per outlet.
- At `/admin.html?studio&outlet=hq` create localized page slots home, shop, offers, category-SLUG or product-SLUG. Specify base 0 for a new slot or the latest release for an existing slot. Submit, have a different reviewer approve and publish as a manager. Restore as draft follows the same review cycle.
- Save the offline catalog online. Use Saved prices to refresh it. These prices are historical. Checkout requires a current online quote.

## API accounts and grants · steps 02.03–02.06

Use the API build with backend 0.20.0 at migration 0023. Choose Sign in, Register or Recover account at the storefront. Use Profile & security for versioned name changes, session revocation, secondary email or mobile verification and review requests. Switching signs out and requires a fresh email code. Verification references must be synthetic UUIDs in the sandbox. Secondary contacts confer no login or staff grants.

At `/admin.html?access&outlet=hq`, managers can grant time-limited access, revoke staff, delegate policy revisions and inspect audit events. Editors can draft and reviewers can decide eligible revisions and identity requests. Enter a decision reason before editing. Server membership and current permissions govern each action. Production permissions remain subject to D10.

## API foundation · steps 01.03–01.05

Use `npm run build:api` for the isolated `dist-api/` bundle. Serve it on a separate HTTPS sandbox origin with FastAPI at `/api/v1/`. For development, `npm run dev:api` uses the same entry graph. Configure the approved API origin via `VITE_CATALOG_API` if separate. Configure the server's browser origin and use HTTPS for signed-in workflows. Use separate browser origins for demo and API builds to isolate cookies, service workers and storage.

| URL | API view | Authority |
| --- | --- | --- |
| `/?outlet=hq` | Published catalog and customer bag | Catalog, identity and orders |
| `/guide/tea/?outlet=hq` | Tea choices, reference photos and pack selection | Published tea and current stock |
| `/?discover=designer&outlet=hq` | Gift box builder using the whole bag | Cart, quote and order snapshots |
| `/admin.html?outlet=hq&code=UX-09-002` | Workspace and support | Records with server-side outlet grants |
| `/admin.html?studio&outlet=hq` | Page, guide and recipe editor | Engagement with independent review |

In the API studio, publish a page per locale with slug `seasonal-theme` and body `classic` or `festive`. The `agent-example` page takes a whole sample percentage from 1 to 100. Both require independent review. The public calculator defaults to a 5% illustration and cannot set partner rates or create payments. The appearance selector follows device time unless overridden. Comparison choices last for the current tab.

### Stage F worksheet checks

With API 0.34.0 open `/admin.html?outlet=hq#records?module=UX-06-018` as an outlet manager. Choose an outlet record before entering observations. Changing the source resets the form. Check worksheet compares the physical count with recorded stock without saving. The preview identifies which fields came from the outlet and which need staff verification. Reviewers confirm the saved evidence separately. A preview never posts or approves a transaction.

These URLs mount the existing API views. Full visual editor parity, other legacy screens and device display integration remain separate work. The guest bag is temporary until server merge. Offline POS receipts are queued separately. No demo business state is imported. `npm run build` and `npm run dev` retain the demo entry points documented below. No hosting rules changed.

Run `npm run lint && npm test && npm run build:api`. The paired backend's `BIMKETHA_API_BUILD=1 pytest -q tests/browser_catalog.py` serves this bundle on loopback TLS with a disposable migrated PostgreSQL database.

[GitHub delivery](docs/FINAL-FRONTEND-GITHUB-DELIVERY.md) · [Functional inventory](docs/FRONTEND-FUNCTIONAL-INVENTORY.md) · [Commercial preview controls](docs/FINAL-FRONTEND-BUSINESS-CONFIGURATION.md) · [Known limitations](docs/FRONTEND-KNOWN-LIMITATIONS.md)

Run `node --import tsx tests/business-configuration.test.mjs` to check the non-posting controls separately. BIMKETHA-FINAL-CLOSURE authorizes simulated configuration and six-branch GitHub delivery only. Production financial rules, merging and deployment remain outside scope.

React 19, TypeScript, and Vite power the Ceylon Reserve storefront and its English-language admin workspace. Local correction branch `fix/frontend-final-acceptance` starts at V8.8 `5bcdf41dc8fd05d3c3696a47ec00db52cf60a200`. Use a separate browser profile with fictional data. Customer and admin pages share the same origin. The sync script targets published V8.3 and can switch branches. Leave it unused on this local branch.

See [final frontend sign-off](docs/FINAL-FRONTEND-SIGNOFF.md), [corrections](docs/FINAL-FRONTEND-CORRECTIONS.md), [regression evidence](docs/FINAL-FRONTEND-REGRESSION.md), [requirements](docs/FINAL-FRONTEND-REQUIREMENTS.csv), [performance](docs/FINAL-FRONTEND-PERFORMANCE.md) and [production decisions](docs/FINAL-FRONTEND-OWNER-DECISIONS.md).

See the [V8.8 product LCP and mobile TBT report](docs/V8.8-PERFORMANCE-ACCEPTANCE.md) and the [V8.8 comparison data](docs/V8.8-COLD-RUNS.csv).

See the [V8.7 paint recovery report](docs/V8.7-PERFORMANCE-ACCEPTANCE.md) for regression results, mobile and desktop comparisons and the [96 cold measurements](docs/V8.7-COLD-RUNS.csv).

Open the [Operations desk](http://localhost:4310/admin.html#operations) for approvals, inventory corrections, reconciliation, campaigns and local recovery. For historical evidence use the last V8.6 columns in the [matrix](docs/V8.6-FRONTEND-REQUIREMENTS-MATRIX.csv). See [local acceptance](docs/V8.6-FINAL-ACCEPTANCE.md), [57 dispositions](docs/V8.6-57-REQUIREMENTS-CLOSURE.md), [integration evidence](docs/V8.6-INTEGRATION-EVIDENCE.md), [owner decisions](docs/V8.6-OWNER-DECISIONS.md), [test procedure](docs/V8.6-TEST-EVIDENCE.md) and [performance](docs/V8.6-PERFORMANCE-ACCEPTANCE.md).

Historical results are preserved in [V8.5 local acceptance](docs/V8.5-FINAL-ACCEPTANCE.md), the [requirements matrix](docs/V8.5-FRONTEND-REQUIREMENTS-MATRIX.csv), [open work](docs/V8.5-REMAINING-ISSUES.md), [owner decisions](docs/V8.5-BUSINESS-DECISIONS.md), [test evidence](docs/V8.5-TEST-EVIDENCE.md) and [performance](docs/V8.5-PERFORMANCE-ACCEPTANCE.md).

Earlier reports include [V8.4 acceptance](docs/V8.4-FINAL-ACCEPTANCE.md), [requirements](docs/V8.4-FRONTEND-REQUIREMENTS-MATRIX.csv), [functional gaps](docs/V8.4-FUNCTIONAL-GAP-ANALYSIS.md), [integration scenarios](docs/V8.4-CROSS-MODULE-INTEGRATION.md), [test evidence](docs/V8.4-TEST-EVIDENCE.md) and [performance](docs/V8.4-PERFORMANCE-ACCEPTANCE.md). Use a separate browser profile with fictional data. Identity, codes, payment, gift cards and payouts are local simulations. See the [acceptance guide](docs/FRONTEND-ACCEPTANCE.md) for workflow checks, branch order and known gaps.

## Run locally

Use Git, npm and Node.js 24.15+ on 24.x (also supported on 22.22.2+ within 22.x, or 26+). See the [V8.3 baseline](docs/V8.3-BASELINE-REVIEW.md), [mobile performance acceptance](docs/V8.3-MOBILE-PERFORMANCE-ACCEPTANCE.md) and [individual cold samples](docs/V8.3-COLD-RUNS.csv). Previous reports include the [V8.2 baseline](docs/V8.2-BASELINE-REVIEW.md) and [customer experience acceptance report](docs/V8.2-CUSTOMER-UX-ACCEPTANCE.md). From the project root run the following commands.

```sh
npm ci --include=dev
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm run dev` for development. For verification, install the matching browsers with `npx playwright install chromium firefox webkit` if missing. Leave port 4281 available for the test preview. After the build, run these checks and start the production preview at [localhost port 4310](http://localhost:4310/).

```sh
npm run e2e -- --workers=2 --retries=0
npm run e2e -- --workers=1 --retries=0 --repeat-each=10 -g "product photo enlarges"
npm audit
npm audit --omit=dev
git diff --check
npm run preview -- --host localhost --strictPort --port 4310
```

With the local production preview running on port 4310, use a second terminal for the additional review checks.

```sh
node --import tsx scripts/verify-review-decisions.mjs
node --import tsx scripts/verify-workspace-evidence.mjs
```

Use [Workspaces](http://localhost:4310/admin.html#records) for decision evidence, [Finance](http://localhost:4310/admin.html#finance) for local statements and [Point of sale](http://localhost:4310/admin.html#pos) for Training, Self scan and central collection after opening a shift. Staff access is a reversible local simulation. See [role limits](docs/V8.6-PERMISSIONS-ACCEPTANCE.md).

With the development server running, open the [shop](http://localhost:5173/) and [admin](http://localhost:5173/admin.html) in the same browser profile. If Vite chooses a different port, use the URLs printed by Vite. `npm run preview` serves the compiled `dist/` directory. Serve the entire build at the domain root on one origin. The shop, admin and offline catalog use `index.html`, `admin.html` and `offline.html` respectively.

On Ubuntu, `bash scripts/sync-local.sh` targets the BIMKETHA frontend directory in Documents. Pass another directory as the first argument to override it. The script clones into an empty directory or fast-forwards a clean checkout with a matching origin. It leaves other branches in place. It stops on uncommitted files, unexpected origins, diverged integration commits or an active Git operation. It runs a clean npm dependency install, tests and a build. It does not push or deploy.

## BIMKETHA artwork

The supplied transparent 2048 × 2048 master is `public/media/bimketha.webp`. Browser icons and the 400 px display mark (`bimketha-seal.webp`) use the same artwork. The editor recognises the previous default logo and preserves uploaded replacements.

The shop displays labels using 24 static SVG layouts generated by Vite from the original product photography and the display mark. Each layout in `scripts/packaging.ts` defines the viewport followed by the centres, dimensions and rotations of the seals. The same assets are served during development and included in the offline build. Original photography remains unchanged. The production build also generates WebP thumbnails and AVIF landscapes. Run `npm run build` before browser tests and serve the whole output from the origin root. Set `BIMKETHA_ORIGIN` to the bare public HTTPS origin at build time when it differs from the reference site. Configure the static host to return `404.html` with status 404 on unknown paths.

## Category availability

In **Website editor → Catalog** choose **Edit category** and turn **Show category in shop** off or on. Publish to apply the change. A pause hides customer listings and prevents purchase while keeping the original category, product details, individual visibility settings, stock records and order history. Use **+ Add category** and **+ New product** to build a range before enabling it. A new product uses the selected category. Set its photos, price, size and translations, then manage stock in Inventory.

## Buying guides

Choose a collection in the shop and select **Read guide**. Customers can also open the guide from a product and return with their quantity intact. A link such as `/?guide=tea` opens the first enabled collection with that topic. The guides are visible to guests and use the current English, Sinhala or Tamil storefront language.

The tea guide distinguishes leaf grades from tea styles, suggests options by preparation and explains the limits of visual checks for added colour. Where the pack gives no grade the shop keeps it unspecified. The guide only lists visible products and uses their recorded tea types to narrow the suggestions.

In **Website editor → Catalog**, choose a product to set its tea type or the grade confirmed on the pack. Under **Categories → Edit category → Buying guide**, select a topic, toggle visibility and add advice or extra label checks in each language. New categories start with general advice. Publish to update this browser's local storefront.

### Photo comparisons

Open `/?guide=tea&photos=1` or select **Compare photos** in a guide. Pick a sample on each side when more than two are available. Select either image to enlarge it. These images illustrate differences in appearance and do not certify the stock for sale.

In **Catalog → Edit category → Photo comparison**, use **+ Add comparison photo** to supply a photo, label and description. Publish the draft. The general guide also uses distinct visible product photos. It needs at least two examples to show the comparison. Uploaded images stay in this browser.

The 24 WebP examples in `public/media/compare/` are resized or cropped from Wikimedia Commons. [Photo credits](src/features/buying-guides/credits.ts) lists the sources, authors and licences shown in the guide. Derivatives retain the respective licences. The BOPF, BOP, OP and PEKOE crops share the same display brightness adjustment.

## BIM AI

The floating button opens the same on-device shopping assistant as the home page and Explore. In the website editor, open AI shopping assistant to change its visibility or hide only the floating button. The shop sign-in rule applies to every entry point. The portrait in `public/media/bim-ai.webp` is the supplied image. The effects follow the shop motion setting and the device’s reduced-motion preference.

BIM AI waves and turns when a greeting appears. The message follows the current shop language. Select the bubble to ask for help or use its close button to mute greetings in this tab. The website editor can switch off greetings independently of the launcher.

## Customer appearance and nature sounds

Use the sun or moon in the shop header to choose **Auto**, **Light** or **Dark** without signing in. Auto follows the device clock from 06:00 through 17:59 for light mode and from 18:00 through 05:59 for dark mode. A new visitor starts in Auto. Existing manual choices are retained. Choose Auto again to resume the schedule. The account preferences and gift dialog use the same setting. Seasonal campaigns still use the Sri Lanka calendar.

In daylight a kingfisher dives, two parakeets pass and a sunbird visits a flower. These visits recur over 34 seconds while the swallows and butterflies keep flying. At night, fireflies and a moon moth join the bats. The perched owl moves its bill with the close calls in the 37-second cricket and cicada loop. The shop keeps the wildlife layer separate from pointer input and pauses motion for reduced-motion preferences. The website editor can turn motion or sound off. Its theme selector changes the isolated preview, leaving customer choices intact.

Original day and night ambience loops are bundled in `public/media/`. Browsers can require a tap, click or keyboard activation before playback. The sound button is at the bottom of the opening scene and in the header after scrolling. Mute persists in this browser, and background pages pause playback. Browser playback tests need an audio output device or a virtual output on a headless machine.

## Feature folders

Start with `src/main.tsx` for route selection. Each feature owns its components, state and browser handlers. If a change spans the shop and editor, keep both sides with the feature.

| Folder under `src/features/` | Responsibility |
| --- | --- |
| `storefront`, `home`, `catalog`, `explore`, `ambience` | Shop shell, hero motion, story, filters, product detail, catalog editing and navigation |
| `account`, `customers` | Local sign-in, guest restrictions, profile, simulated verification, addresses and admin customer views |
| `cart`, `orders`, `delivery`, `gifting` | Bag, stock validation, order status, delivery options and multi-recipient gifts |
| `promotions`, `rewards`, `seasons` | Campaigns, popups, flash prices, games, Colombo calendar and seasonal effects |
| `recipes`, `community`, `subscriptions`, `assistant` | Recipe book and editor, moderation, refills and local shopping suggestions |
| `passport`, `partners`, `mobile` | Batch QR, applications, agent and franchise tools, wholesale quotes and installable web experience |
| `admin`, `website-editor`, `records` | Admin navigation and common controls, preview, release history, workspace registers |
| `inventory`, `pos`, `packaging`, `finance` | Lot allocation, shift sales, customer display, packaging batches, journals and financial statements |
| `automation`, `analytics`, `trade` | Reviewed rules, local forecasting, quote approval, posters, driver assignments and collection records |
| `warehouse`, `people`, `governance`, `engagement` | Procurement, quality control, attendance, payroll review, audit, learning and customer support |

React renders the main customer and admin views, the website inspector, and the offline catalog. Vite bundles the application from strict TypeScript and TSX modules. Some shop and editor features use typed markup builders and direct DOM updates for animations and controls. The storefront uses scoped event listeners for the remaining template actions. `src/shared/` owns storage, media, template conversion and the runtime bridge. The classic script loader has been removed. The Node scripts for fixtures and offline packaging stay outside the application source.

Edit the service worker in `src/features/mobile/bk-sw.ts`. TypeScript generates `public/bk-sw.js` before development and production builds. The Vite configuration copies the public media, manifest, QR license and generated worker. Older generated scripts under `public/runtime/` are excluded from distributions. Add any new top-level public asset to the copy list.

### Admin workspace coverage

The [workspace index](docs/WORKSPACE-RULES.md) links all 310 entries to their rules. It lists decision inputs, evidence and which entries can use local data or apply a transaction. The 11 policy files live under `src/features/records/policies/`. Policies provide a result or hold reason as fields change. The same checks run when saving and advancing a record. Linked values are checked for changes at review and posting. Operators can assign one follow-up per revision.

Use `UX-13-005` to try a hold. Enter a reference, an amount of 50, an invoice total of 100 and receipts of 60. Save and reopen the record. Changing the amount to 60 gives an open receivable of 40 and enables review. For a payment allocation, select a local approved invoice with an available balance first. Use a second demo operator for approval.

## Business settings

Open [Operations](http://localhost:4310/admin.html#operations) → Policies for Bonus, Royalty and Tax. Preview values, save a draft, submit and switch to an independent demo reviewer. Expand a revision to restore it as a draft. The same approved royalty terms appear under the franchise outlet. [Examples and precedence](docs/FINAL-FRONTEND-BUSINESS-CONFIGURATION.md) describe these non-posting calculations. Use [POS](http://localhost:4310/admin.html#pos) for shifts and [Partners](http://localhost:4310/admin.html#applications) for agent and franchise applications. Physical mobile, screen reader and receipt printer checks remain pending.

## Exercise the workflows

1. In the shop, switch between English, Sinhala and Tamil, or change light and dark mode. Add a product, open the bag, and choose **Checkout**. Select **Use demo account** and use sample details. No money moves.
2. In **Admin → Orders**, review the order. A manual transfer waits for review. Rejection releases its stock. A confirmed order can be dispatched and then marked delivered.
3. Open **Inventory** and choose **Flash sale** on a row. Select the products, discounts and dates. Save via **Publish changes**. The active storefront shows the best applicable price. A scheduled promotion is visible only during its active period.
4. Under **Recipe book**, create or edit a recipe, choose linked products, and preview the result. **Publish changes** updates this browser. In **History**, a previous version can be loaded as a draft. The latest 15 published versions are retained.
5. In **Point of sale**, open a shift, create a sample bill and record simulated cash. Check **Reports** and **Inventory**. Each demo SKU starts with 40 units. Packaging and adjustments add journal entries.

6. In **Workspaces**, search for a module ID, assign its record and add a due date. Follow **Open related tools** to perform the underlying task. Return to the record and enter the requested evidence to close it.
7. In **Automation**, preview a stock rule with a threshold of 50. Submit, switch the demo operator and approve. Return to the assigned operator to start and resolve the generated tasks.
8. In **Trade quotes**, confirm buyer consent, prepare a quote, and approve with a different operator. Creating an invoice sends it to **Finance → Journal review**. A finance reviewer must approve before it posts.
9. In **Delivery routes**, assign a confirmed delivery, enter a tracking reference and progress the stop through dispatch and proof. The order desk uses the same status.
10. For offline POS, run `npm run build` and `npm run preview`. In **Point of sale → Offline access & devices**, install the files on localhost or HTTPS. See the [offline handover](docs/FRONTEND-ACCEPTANCE.md#offline-handover) before moving a queue between demo profiles.

## Frontend limits

Use fictional information only. The browser stores profiles, orders, campaigns and revisions locally. Uploaded media uses IndexedDB. A different device, browser profile or port has a separate dataset. Clearing site storage removes the local data.

Google, Facebook, email verification, password recovery and two-factor prompts are simulations. The demo code is 246810. Device records and sign-in history are local simulations. Account closure disables the demo profile and retains its history. The admin page has no server-side access control. Do not use real credentials or put this build in front of real customers.

The assistant uses local rules. Refills are prepared on a visit, with no background charge. Payments, shipping and batch provenance are demonstrations. The workspace rules use demonstration values pending business review. All 310 modules share register components. Of these, 36 offer source lookups and 20 support an explicit action in another local tool. Other decisions are recorded for follow-up. A completion record alone never moves funds or stock. This repository has no backend, production identity provider, central database or deployment configuration.

## Checks

`npm test` runs Node tests and React tests using jsdom covering the TypeScript source layout, all 310 workspace decisions, direct posting actions, bundled assets, QR generation, account flows, localized views, stock reservations, sales, packaging, gifts, moderation, refills, seasonal boundaries, recipe validation and release conflicts. `npm run build` performs strict TypeScript checking and produces all three HTML pages with their offline assets.

After the production build, install the browser engines once using `npx playwright install --with-deps chromium firefox webkit` on a supported test machine. Then run `npm run e2e` to start a temporary preview server on port 4281 and test the three configured layouts. Tests create their own fictional data. For reduced disk usage, `npm run e2e -- --trace=off` skips debug traces.

For responsive checks during development, open [the viewport tool](http://localhost:5173/scripts/viewports.html). Use Phone, Tablet and Desktop to inspect the shop, admin pages and recipe editor. This tool stays outside the production build.

### Section 09 · Server register

Use the API build with backend 0.27.0. Sign in, open Operations → Point of sale or visit `/admin.html?outlet=hq&device=T1#pos`. The direct `/pos.html` entry and the demo terminal's Open server register link use the same API client. Demo data never migrates into the server shift. Select an enabled terminal, open a shift and scan an exact SKU or released batch code followed by Enter. A batch URL can identify a pack. Stock issues follow server expiry order.

Hold an untendered basket to resume it in the same shift. Request a discount, have a separate reviewer approve it, then refresh and load the approved basket. For points, look up the member by account UUID. Use a member-requested, independently approved redemption UUID and its reserved amount from the partner portal. The cashier posts it with the sale. Card and QR are simulated. Reconnect and sync saved cash tickets before closing. Shift reports and daily closes use server postings.

Training uses memory only. Open Customer display in another tab on the same browser origin. Browser printing and reprinting use the selected receipt. Physical printer verification is pending.

### Section 10 · Partner portal

Use the API build with backend 0.28.0. Sign in at the catalog and choose Rewards and partners. Apply or renew with a synthetic evidence UUID, territory and contract revision. Staff use Operations → Partner operations. Review and post the application, then select it under Propose agreement. A second review and explicit posting activate the contract. Publish the agent profile through Storefront moderation before sharing the referral link.

Use New lead to link a buyer account, record follow-ups and request samples or a handoff. Approved samples issue stock on posting. Approved returns restore the issued lots. The portal shows attributed sales, ledger entries and settlement history. Trade users request a dated quote, then place a distributor order against the posted quote. Managers prepare invoices and allocate payments. Each approval and posting is separate. No real identity files, bank details or payments belong in this sandbox.

### API admin workspaces

Use `/admin.html?outlet=hq#records?module=UX-06-009` in the API build with a valid outlet session. Search by module title or code. A pinned selection is temporary. The form uses the signed-in identity. Supply the business service UUID or live source where required before submission. “Action reason” describes the revision, while “Reason” belongs to the form. A version conflict keeps the unsent values until you choose to reload.

Approval and execution are separate actions. For a supported correction, request independent review before executing the reversal. Staff account linking requires existing outlet access. Document entries use evidence IDs only. Keep real personnel data out of sandbox tests.

### Community, inbox and reporting

In the API build, follow the community link from My account or open `/engagement.html?outlet=hq&locale=en`. Choose a published product for a gift, refill or community submission. Collecting a gift bundle or renewal changes the bag. Gift card redemption uses the separate sandbox balance in My account. Published guides, recipes and course questions follow the selected language. Personal certificates and marketing history appear under My activity.

Managers can open Campaigns, alerts & period reports from Operations. Use an independently published template or rule and supply a decision reason. Schedule in device time, then use Run due or the backend engagement worker. Refresh activity for execution history. Campaigns reach the local inbox only. Order email preferences are independent. The report uses inclusive Colombo dates. The optional 5% illustration stays outside CSV exports.

### Final acceptance

Commercial policies shows the outstanding owner evidence for each decision. The editor is available only when the API explicitly confirms a sandbox with live policies disabled. Simulation revisions cannot authorize rollout.

After building, run `npm run e2e` for desktop Chromium, tablet Firefox and mobile WebKit. The separate `node --import tsx scripts/verify-workspace-evidence.mjs` checks 310 original local review journeys against an existing localhost preview. Set `REVIEW_PORT` to the preview port if it differs from 4310. The backend's paired browser suite verifies the API build and PostgreSQL independently.

### API storefront information

The API build reads localized pages from the selected outlet’s published engagement library. In the studio, use story-01 and story-02 for ordered scenes, faq- followed by a topic for questions, and academy, contact, privacy, terms, refund or shipping for individual pages. Use the site slug displayed in Delivery settings for town listings. The source and collection outlets must both enable the connection. The title is the town and the body supplies the address and hours. Submit each locale for independent approval before publication.

Customers can enlarge a product photo, zoom to 2× and return to the selected pack. Policies are also available in the bag. Contact and course actions require sign-in. The backend browser suite exercises these paths with the API build using `BIMKETHA_API_BUILD=1 pytest -q tests/browser_catalog.py -k information` against disposable PostgreSQL.

## Stage G • Docker API package

The web image serves only the output of `npm run build:api`. Open `/?outlet=hq` for the store and `/admin.html?outlet=hq` for operations. The admin shell is public HTML. The API checks the signed-in account and outlet grant before returning the directory or accepting staff commands. The localized shop, offers, product, category and tea guide routes resolve to the storefront. Unknown paths retain their 404 response.

Test with the paired backend's `scripts/build_staging.sh` and `scripts/test_staging.sh` on loopback. The browser script runs from the backend directory and uses its isolated mail capture and disposable HQ manager. No external mailbox or permanent credentials are required.

## Stage H • Catalog preparation

As an outlet manager open Staff controls → Catalog imports. Under Check browser storage before migration, Count local data reports key counts and known cache and media stores on this origin. It reads no ticket contents, sends no inventory and does not clear data. Reconcile unsent POS bills separately on each terminal.

Use the downloadable header with synthetic records in this environment. Run dry check to validate the outlet catalog and decode each distinct packaged image. Missing images block submission in this screen. Edit the CSV to invalidate the preview and check again. Image availability is a browser check. Ownership, commercial terms and publication still need independent review.

### Stage I period reports and reconciliation

With API 0.35.0, managers can load 26 period reports and 15 statement checks from Operations. Dates use Colombo calendar days. Compare outlets in UX-06-045 using a separate manager grant for each outlet. Only the current outlet is saved. Statement checks require an exact closing total and independent evidence. Traffic and tax use approved manual entries with evidence in the form `Daily YYYY-MM-DD reference`. Missing days are excluded. Reviewers must check coverage, references and staff fields before approval. No accounting entries are posted.

### Stage I.03 and I.04 evidence

API 0.36.0 adds restricted reference checks and a document register in Operations. Use the customer account ID for explicit offer preferences or an open shift ID for register status. For external evidence, enter redacted values, tick “Register a checked copy for reuse” and submit an issuer reference, edition and validity dates for independent approval. Select a current document or enter the exact restricted reference as its registering manager. Approval never sends messages, logs in a cashier or authorizes payments. Archiving a registered approval withdraws it permanently.

### Stage I.05 and I.06 comparisons

Use an independently approved manual worksheet as the original for a staff comparison. Change a quantity, check the displayed units, preview and save the alternative separately. For policy simulations, draft the terms under Simulation policy in Operations. An independent reviewer follows Review policy and history to approve the sandbox revision. Refresh, select the approved version and preview the sample. Changed inputs and new revisions require a new preview. No preview or approval changes live settings or posts a transaction.

### Stage I.07 device and provider evidence

With API 0.38.0, open Device or provider evidence in Operations and check an adapter operation UUID and subject alias. A timely signed observation supplies locked values. Missing or late evidence leaves manual review available. A recorded event can report a failure. Independent review cannot trigger a payment, a hardware command or a restore. Adapter signing keys belong only on the server and the authorized test adapter.

### Stage K data separation

The API build checks every emitted JavaScript chunk for the demo bootstrap, catalog defaults, browser catalog store and assumed inventory. Keep the demo build available for local fixtures. Run `npm run build:api` and `npm test` when changing either entry graph. This check covers named modules only. Product names used by the tea guide are display rules, not a price or inventory source. Use only synthetic files in Catalog imports. Prepare private catalog candidates outside both repositories.

Run `node --import tsx scripts/demo-inventory.mjs` to list the demo products. This report deliberately has no import SKUs or opening quantities.

### Editable D01–D14 recommendations

In the API build, open Controls → Commercial policies with the Business Owner account for the selected outlet. Select a decision and choose **Load recommended terms**. Edit the sandbox example, give it a reference, start and end dates and a reason, then save a draft. Loading alone makes no API write. Use **History → Edit copy** to revise saved terms. Save before switching decisions. Independent review and application are separate steps.

D01–D03 support sample calculations. D04–D14 record guidance. The D10 link opens the actual staff permission editor. Sample financial amounts, dates and rates do not authorize live payments, tax, refunds or stock changes. See [all starting terms](src/features/records/recommendations.json).

### D11 · Controlled offline sales

Use the API build with backend 0.41.0 on HTTPS or localhost. From Staff & approvals select **Offline POS settings**, or open `/pos.html?outlet=hq#offline-settings` for the assigned outlet. A Business Owner with POS management access chooses the outlet default or one registered terminal, edits limits and exclusions, enters a reason and proposes a change. A different owner or Super Admin with POS management access reviews the same scope and approves the exact revision. Reload after another user acts. Previous approvals can be copied into a new proposal. Use outlet settings to remove a device override. Temporary overrides expire 1–60 minutes from proposal.

Cashiers must open the shift online. Defaults allow offline cash up to LKR 25,000 per receipt, 10 tickets and LKR 100,000 per register within four hours. Previously synced offline tickets count against the rolling limits. Renew access online without resetting the totals. The last verified stock less pending tickets limits disconnected sales. Redemption, discounts, electronic tenders and returns require a connection. Members already identified online can earn points after successful sync when enabled.

New saved register tickets use browser encryption with a non-exportable IndexedDB key. Use a trusted browser profile with site storage, Web Locks and Web Crypto. Do not clear site data, change browser profiles or reset the device with unsent tickets. Reopen the same outlet, register and account online for recovery. Automatic sync attempts once per reconnection or reload. Use **Sync saved tickets** for manual recovery. Check **Reviews** before accepting additional cash on a disputed sale.

## D09 · Loyalty settings

Use the API build with backend 0.45.0 and migration 0036. Go to Staff & approvals → Loyalty settings at `/admin.html?access&outlet=hq#loyalty-policy` with your outlet code. The Business Owner can propose earning channels and rates, annual tiers, redemption rules, expiry notices and an optional birthday message. Enter a member announcement and a decision reason. Select a future local time to announce before activation. A different Business Owner or Super Admin approves.

My account and Rewards and partners show approved terms and expiry warnings. Reserve points in the partner portal for a connected register. Staff approve the reservation and a different cashier completes the sale. Reject outdated reservations before making a new one. Offline sales can earn once on accepted sync when both offline and loyalty policies allow it. These are sandbox operations.

## D07 · Batch provenance

Use the API build with backend 0.46.0 and migration 0037. Under Staff & approvals → Batch provenance the Business Owner can propose new controls for the selected outlet. Enter a reason and request independent review. Confirm the active version before packing.

In the Supply desk select an accepted supplier lot, enter the manufacturing date, public origin and private evidence references, and reserve the run. Attach certificate and rights references when required. A different reviewer verifies the source and records an inspection reference before release. Sample lots remain outside retail stock. Review linked orders, receipts and transfers on the batch. Use the finished batch reference for storefront lookup. Public QR responses omit supplier lot codes and supporting evidence. The batch reference embeds the production date even when date fields are hidden.

## D05 · Settlement controls

Pair the API build with backend 0.47.0 and migration 0038. Open Staff & approvals → Settlement settings for the selected outlet. A Business Owner proposes cycles, reviewed fee and credit permissions, the dispute window and the escalation threshold. A different administrator approves.

Use Operations → Settlement review to reconcile completed cash and COD periods and investigate disputes. Enter signed net movements in LKR and attach a reason or evidence reference. A different reviewer confirms each period. In Partner operations, prepare the oldest completed statement, review and post it. Partners can dispute an eligible posted statement in Rewards and partners. Correct posted periods with linked adjustments. All transfers remain sandbox ledger entries.

## D04 · Commission payouts

Use the API build with backend 0.48.0 and migration 0039. Open Staff & approvals → Commission payout settings as Business Owner. Propose the clearing delay, transfer weekday, minimum, weekly cap, hold review interval and pause switch. A different administrator approves the policy.

Finance uses Operations → Commission payout review. Use synthetic PAYEE- references, never bank details. An agent requests a withdrawal under Rewards and partners. Finance checks it, a different authorized manager approves and Finance records the simulated bank transfer on the allowed day. Reject stale reservations before resubmitting. Review post-payment returns before preparing the next statement. No real payment is initiated.

### D03 sandbox tax

Open **Staff & approvals → Tax settings**. The owner proposes an outlet schedule and another administrator approves. Tax starts disabled. Use sample evidence only. Taxed carts require a matching merchandise rule and an online register. Quotes, invoices, POS receipts and refunds show the amounts from their saved revision. This build does not issue statutory invoices or file taxes.

### D02 sandbox royalties

Under **Staff & approvals → Franchise royalty settings**, the owner links the current franchise agreement, enters a signed reference and proposes the terms. A different administrator reviews the proposal. **Operations → Franchise royalty review** handles completed monthly statements, credit offsets and payment records. Finance prepares and posts each entry with separate Business Owner approval. The franchise portal displays posted balances and credits. These screens use test references and initiate no transfers.

### D01 sandbox agent bonuses

Open **Staff & approvals → Agent bonus settings** to propose a target, fixed amount, cap, return window, due day and channels. A second administrator approves. **Operations → Agent bonus review** handles Finance review, Business Owner approval and posting. Agents can check their own monthly sales, holds, award and adjustments in Partners. Posting affects the ledger. Withdrawals still use the outlet payout process.

### D12 collection

In the API build, open Staff & approvals at `/admin.html?access&outlet=hq#collection-policy`. A Business Owner enters a decision reason and proposes local and cross-outlet pickup, capacity, delegate authorization and timing. A different authorized administrator approves. Existing pickup orders keep their original rules.

On the dispatch board, pick and pack the order. For another outlet, send it and record receipt at that desk. When ready, the customer opens Bag → Orders and requests a one-time pickup code. For delegated pickup, share the chosen non-personal reference with the collector separately. Refresh dispatch after code issuance. Enter the code, the matching delegate reference if applicable and a separate proof reference. Never put a code into evidence or notes. Expired orders require review and inspection.

### D13 referral settings

Open Staff & approvals at `/admin.html?access&outlet=hq#referral-policy`. Choose the correct outlet and enter a decision reason. The Business Owner proposes channel eligibility, minimum spend, customer points, percentage and delay. A separate administrator approves. Review completed sales in the same panel. Compare the buyer, source, partner and supporting evidence. Hold suspicious matches for another reviewer. Register users can scan an agreement URL and identify the buyer. Offline receipts qualify at sync.

### D14 wholesale credit

Open Staff & approvals → Wholesale settings at `/admin.html?access&outlet=hq#wholesale-policy`. Select the outlet. The Business Owner proposes terms and a different administrator approves. In Wholesale credit review at `#wholesale-review`, Finance enters an evidence reference and decision reason. The Business Owner independently approves or declines the request. A zero account limit suspends new credit.

A buyer signs in to `/partners.html?outlet=hq` to check balances, request a quote and place an order. For a prepaid sale, Finance verifies a full receipt against the posted quote before the Owner approves it. Use the prepaid option on that quote. Review invoice reminders in Trade credit. Staff prepare invoices and allocate payments to the original invoice ID. Use synthetic references during testing.

### Register hardware profiles

Use the API register in a secure browser. Open **Receipt paper** to choose Auto, 58 mm, 80 mm, A4 or Letter. Match the paper in the driver. Use 100% scale and disable browser headers and footers. The setting is per browser profile. Restricted storage keeps the selection until reload. Thermal rolls use up to 48 mm or 72 mm of text. Check long IDs, totals and paper feed with your printer.

Open the sale in History. Preview, print, reprint and Save receipt text use the selected receipt. The text download is available from preview. Keep the file private. Verify physical output before handing it over.

Use a USB or Bluetooth scanner in keyboard mode. In Training mode focus Scan SKU or batch. Try one SKU, a batch code and a web URL with a single batch parameter. Enter is the usual suffix. Tick Scanner ends with Tab for Tab-suffixed readers. Shift+Tab still navigates. For a reader without a suffix, use Add scan.

Open Customer display in a second window on the same browser profile and origin. Move it to the buyer screen. A five-second signal refreshes the basket. After 20 seconds without an update the display clears stale totals. A separate network tablet, serial pole display, raw ESC/POS printer, cash drawer or payment terminal may require a driver or vendor integration. Confirm actual hardware and paper output before live use.
