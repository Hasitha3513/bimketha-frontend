# BIMKETHA frontend QA · 25 December 2026

Branch `feature/frontend-qa-seo-hardening-v8` started at the clean fetched
`origin/feature/visual-comparisons` tip `f02061ed6980d169e3010141a321e677af299bee`.
No local commits, conflicts, untracked files or active operations at start.
Reviewed application commits d856318, c1226fa and 05197e1. Local static builds
and isolated browser profiles only. The public reference was read-only.

## Reproduction and results

Ubuntu 26.04.1 LTS x64, Node 24.22.0, npm 11.19.1, Git 2.53.0. Playwright 1.56.1
used Chromium 141.0.7390.37 at 1440×900, Firefox 142.0.1 at 768×1024 and
touch WebKit 26.0 at 390×844. en-GB, Asia/Colombo except explicit time tests.
The locked release lacks a native Ubuntu 26.04 target. This machine used
PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 and temporary Ubuntu 24.04
libraries for the WebKit launcher. Temporary copies of playwright.config.ts
changed launcher path, absolute paths and preview ports (4282/4283). The same
projects, viewports, action limits, assertions and zero retries were used.

| Local command | V8 | Reviewed |
|---|---|---|
| npm ci --include=dev | 73 installed | 78 installed, sharp 0.35.6 build only |
| npm run typecheck | pass | pass including worker |
| npm test | 100 pass | 104 pass |
| npm run build | pass | pass, packaging time advisory |
| npm run e2e -- --workers=2 --retries=0 | 147/147 | 174/174 in 4.6 min, 58 per engine |
| npm audit --omit=dev | 0 | 0 |

Final run: zero failed, skipped or blocked. Additional WebKit repeats of
cross-tab theme and idle-promotion checks passed 6/6 with retries disabled.
A temporary preview left on the previous port was stopped before the full rerun.

No lint script. Full npm audit still flags three high and one critical development
findings. Keep previews on localhost and review Vite and test dependencies separately.
No automatic audit fixes. No runtime dependency added.

## Defects and regressions

The browser keys above define the test locale and geometry unless stated otherwise.

| ID / priority | Reproduction and cause | Expected result and verification |
|---|---|---|
| R1 high | Request /admin.html?studio=catalog. Public 307 to /admin?studio=catalog plus V8 client redirect produced two .html requests and no editor in a capped Chromium replay. Model and preview checks also assumed .html. | Shared admin detection, no client document redirect. Real 307 fixture opens an editable catalog with one redirect. Check all three aliases, display, hash, noindex and editor isolation. |
| S1 high | Original home and ten guide queries shared the shell and English head. No product anchors on 12 cards. Filters and details lacked history. | Static default catalog plus React links, language-specific metadata, reload, Back/Forward, quantity and choice tests in discovery.test.mjs and routing.spec.ts. |
| S2 high | Public robots.txt and sitemap.xml returned 404. Missing files could return the Vite SPA fallback. | Post-build generation. HTTP text/plain and text/xml respectively. Parsed 99 unique URLs, one source H1 each, matching canonicals, reciprocal language links, no missing referenced local files. |
| V1 medium | Hide tea and revisit a bookmarked page. Static content cannot know local visibility. | Client validates availability before displaying a dialog, rejects paused bookmarks and removes stale customer metadata. Existing availability tests cover disabled categories, saved flags, empty shop and creating stock entries while paused. |
| P1 high | Cold home fetched 6.23 MB of images, including four offscreen tour packs. Desktop landscape used fill. | Build responsive WebP derivatives of sealed layouts, retain originals, lazy tour photos, defer night art, use cover. A first sharp raster lost embedded WebP layers, so PNG inputs are used during rasterization. Checked transparency and branded hero screenshot. |
| U1 medium | Navigate or choose a theme before the automatic campaign timer. V8 only guarded an open menu. A delayed board could take focus after dismissal. | Timer boundary, keyboard, click and history tests preserve the idle popup and manual offers. Earlier WebKit timeout did not reproduce on the clean baseline. Causation by the popup is unproven. |
| U2 medium | Catalog followed the long tasting tour, offers and discovery. Light label used #967335. Regular product photos had no enlargement control. | Default catalog first, tour retained. Label #70501d, keyboard zoom dialog, Escape restores focus and quantity. |
| O1 medium | With a saved catalog, a nested guide URL failed offline because only / and /index.html had a fallback. | Worker handles nested public paths and admin aliases. Stop a dedicated static preview after saving, open /si/guide/tea/ and check a cached product image decodes. |

First-run evidence: WebKit did not support synthetic 307 fulfillment, so the
regression uses real HTTP. Firefox Playwright page.reload after pushState
reported a new navigation with a duplicate entry. Browser location.reload
reported reload and preserved quantity/history. A first comparison regression
lost photos=1 when changing the URL, fixed by capturing it before navigation.
The first integrated run exposed two old button selectors in Chromium/Firefox
and terminated with SIGTERM during test 135/171. The category test now requires
a named anchor, exact href and working reload. A focused offline test observed
live responses in Chromium and Firefox despite offline emulation. A stopped
static origin verifies actual loss instead (3/3). No timeout increases.

## Publishing boundaries

Build with a bare HTTPS BIMKETHA_ORIGIN (default
https://bimketha-day-night.black-grass-2345.chatgpt.site, verified HTTP 200).
Serve dist/ at the domain root with directory index support. The generated
paths cover home, 12 products, ten categories and ten guides per language.
English uses /, Sinhala /si/, Tamil /ta/. Check /product/ceylon-black-tea/,
/si/category/tea/ and /ta/guide/tea/. The static source includes a no-script
catalog, not a snapshot of a shopper's DOM. React supplies interactive content.
The old /?guide=tea&photos=1 resolves to the tea guide, with comparison selections
in history. View variations are not separate sitemap entries. No stock,
discount promises, prices or ratings are hard-coded into discovery markup.
No unsupported structured data was added.

Browser-only categories and products have local query links, not public pages.
Admin edits, uploaded photos, paused products, prices and stock cannot update
another browser's HTML or sitemap. The initial HTML for query variants shares
the static path's metadata until React runs. Admin and offline shells are
noindex. Query-based private and preview states use runtime noindex. Robots
rules are not access controls. Shared publishing would need a separate approved
release process. New public pages are unverified on the unchanged public host.

## Coverage matrix

| Area | Executed evidence | Boundary |
|---|---|---|
| Shop and discovery | Search, language changes, filters, empty states, wishlist rules, bag persistence, direct pages, sample swap, comparison zoom, all ten categories, custom upload/removal, trilingual guides, keyboard entry, reload/history | No independent verification of tea provenance. No new sorting or size selection rules. |
| Checkout and gifts | Guest gate, gift/hamper and address, subscriptions, local receipts, flash and order discount precedence, stock reservations, rejection, returns, refunds, ledger reversals and duplicate handling | Simulated money and shipment. Not every tax/coupon permutation or concurrent tab race. |
| Identity and engagement | Registration and invalid OTP, 2FA, recovery-code reuse, device revocation, account isolation, old owner record adoption, points, refills, assistant animation, recipes, community and calendars | No provider integration, real notifications or security certification. |
| Appearance | Every minute of local day including 05:59/06:00/17:59/18:00, alternate device clock, manual override, reduced motion, animal animation, audio playback/mute, restore and clock changes | Browser media state checked. No physical speaker assessment, exhaustive permission combinations or prolonged heap leak test. |
| Editor and operations | Editor sections, local draft/publish, upload persistence, timed sale engine, stale releases, product flags, inventory, passport QR, order stages, POS, offline search and duplicate reconciliation | No shared production permissions, real scanning hardware or exhaustive rollback and worker upgrade paths. |
| Registers | Directory vs WORKSPACE-RULES.md, titles, task, action link, form inputs and layout; synthetic valid and malformed policy inputs, representative save, reload and side effects | Rendering a form does not verify a real transaction. 36 source lookups and 20 explicit actions per project documentation. Other entries record a decision for follow-up. |

Registry reconciliation found 310 IDs, 310 distinct, none missing. See
[workspace rules](WORKSPACE-RULES.md) for each ID and policy. All groups
participate in directory, policy and browser screen loops. Examples below are
representative additional coverage, not independent sign-off of every operation.

| Workspace group | Screens | Representative additional checks |
|---|---:|---|
| Marketing agent | 39 | Attribution and withdrawal |
| Franchise member | 47 | Outlet onboarding and transfers |
| Outlet POS | 33 | Holds, split tenders, refunds, offline sales |
| Bulk & packaging | 34 | Pack quantity, label, recall |
| Warehouse & procurement | 22 | Receipt, inspection and rejected lots |
| Wholesale & distribution | 13 | Trade minimums, quotation approval |
| Delivery & fulfillment | 10 | Retry, proof, returns |
| Head office ERP | 59 | Payroll and assets |
| Finance & settlement | 23 | Closed periods, balancing and reviewer separation |
| Marketing & academy | 16 | Opt-in audiences and certificate criteria |
| Support & governance | 14 | Linked replies and device revocation |

## Layout measurement

First regular card top, document CSS pixels. Fresh Chromium, English, reduced
motion, height 844, waiting for fonts. These are positions, not analytics.

| Width | V8 | Reviewed |
|---:|---:|---:|
|320|3757|1344|
|360|3757|1344|
|390|3761|1346|
|768|3869|1269|
|1024|3266|1278|
|1366|3509|1323|
|1440|3585|1342|

At each width checked three home languages, Tamil tea guide, Sinhala product,
catalog editor and records. No page or sampled region horizontal overflow,
page exceptions, console errors or HTTP failures in these 49 loads. Actual
Chromium tab zoom at 200% on a 1366px window gave 683px viewport and document
width for all three homes, English tea guide and editor. CSS zoom alone did not
exercise the same responsive breakpoints. Checked phone screenshots of brand,
bag, assistant and dock plus Tamil guide wrapping. This is not a full WCAG,
physical device, touch target, HTML validation or screen reader audit.

### Manual follow-up

1. On a clean profile serve dist/ on localhost. Open /admin.html?studio=catalog
   via the redirect fixture. Check one redirect, English controls, draft
   isolation and noindex. Publish a paused category and check old bookmarks.
2. Visit /si/guide/tea/, choose comparison samples, enlarge, close with Escape,
   refresh and use Back. Repeat in Tamil. Compare the body with JavaScript
   disabled. Check link focus and pronunciation on a physical screen reader.
3. With an empty demo profile wait for the welcome offer. Dismiss and open
   theme controls, shop, cart and checkout. Check small phones in landscape,
   high text scaling and long translations. Repeat on native Safari.
4. Before any future release, test a previous worker installation upgrading
   with an unsynced fictional POS queue and verify duplicate import protection.
   Confirm identity providers, real stock and payments separately if ever approved.

## Local Lighthouse measurements

Lighthouse 13.9.1 outside the app, performance category, Headless Chromium
141 on this laptop. Three fresh profiles per URL and device for each revision,
12 cold runs per revision, done separately from the full test suite. Medians
below compare the built V8 preview and the reviewed build, both at
http://localhost:4310/ and http://localhost:4310/?guide=tea&photos=1.
Mobile 412×823 DPR 1.75, simulated RTT 150 ms, 1638.4 Kbps and 4× CPU slowdown.
Desktop 1350×940 DPR 1, RTT 40 ms, 10240 Kbps and 1× CPU. Decimal MB.
These local simulations do not measure customers, rankings or field Core Web Vitals.

| Page | Score | LCP seconds | Transfer MB | Images MB | Requests |
|---|---:|---:|---:|---:|---:|
| Mobile home | 66 → 71 | 21.69 → 7.60 | 6.71 → 1.65 | 6.23 → 1.16 | 44 → 40 |
| Mobile tea | 67 → 71 | 17.34 → 8.11 | 7.14 → 2.28 | 6.66 → 1.79 | 52 → 49 |
| Desktop home | 83 → 96 | 3.03 → 1.39 | 6.71 → 2.13 | 6.23 → 1.64 | 44 → 41 |
| Desktop tea | 84 → 93 | 2.81 → 1.66 | 7.14 → 2.43 | 6.66 → 1.94 | 52 → 48 |

Mobile home LCP remained the hero heading. Mobile tea shifted from tasting art
to the hero sprig. Desktop home typically measured the sprig, and desktop tea
moved from the tasting stage to the guide thumbnail in two of three runs.
On the first mobile home run the 642 KB reserve SVG became a 108 KB labelled
WebP. Full and small valley images (387 and 96 KB), kitchen art (281 KB) and
font delivery remain optimization candidates. Mobile LCP still needs work.
The lab did not establish field performance or a guarantee about the public host.
