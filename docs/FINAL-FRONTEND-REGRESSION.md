# Final frontend regression

## Closure · 2026-12-26

Tested c7804355a9f26e64a9da28d1c20e51521ff307f9 on the production build. Use the commands and Ubuntu compatibility setup below. Playwright used the original three projects, 6,500 ms action timeout, two workers, zero retries and isolated port 4281. The temporary configuration supplied absolute paths, the WPE launcher and Vite --bypass-lock for the second preview. The owner preview remained on 4310.

|Check|Result|
|---|---|
|npm ci --include=dev, lint, typecheck and production build|PASS. Existing esbuild allowScripts notice. No dependency changes.|
|npm test|286/286. All 281 baseline cases retained, including seven BC cases extended for newly available modes, plus five new tests.|
|Browser run one|357/357 in 9.0 min. 119 Chromium, 119 Firefox, 119 WebKit.|
|Browser run two|357/357 in 8.9 min. 119 per engine.|
|Unique tests|643 from 629. Added five Node tests and three browser journeys on each engine. No skipped cases.|
|Independent repeats|Photo 10 per engine, wildlife 20 and seasonal 3. All 30, 60 and 9 passed respectively.|
|Configuration|41 Node cases and 9 journey executions per full run. A separate production check repeated all nine with fictional assignments, asserting agent, franchise and outlet selections after each Calculate and Restore plus reload.|
|Integration|60/60 mapped local outcomes below. INT-55–57 remain non-posting.|
|Workspace evidence|310 distinct Chromium workflows passed scripts/verify-workspace-evidence.mjs. Review decisions script passed. Independent blank, duplicate and Restore rejection 310 each. Duplicate revise rejection 309, excluding final-only UX-15-003.|
|Responsive and input|195 distinct layouts without overflow, broken images or detected collisions. 195 control clicks. Minimum heights 46, 50 and 107 px for home, product and comparison. Nine landscape touch checks and six 200% Chromium focus checks passed. Firefox emitted 65 autoplay warnings and 13 preload warnings.|
|SEO, assets, appearance|99 public paths, 44 referenced assets, admin and offline noindex. Eight matching V8.8 screenshots. HTTP 200 and visible controls for 19 entry points.|
|F01–F04|Recovery, receipt and export, localized cancellation and wildlife checks passed. Historical intermittency remains a risk.|
|C01|Reproduced exactly as in the table below for both WebKit launchers and minimal HTML. Chromium passed both controls.|
|npm audit, npm audit --omit=dev|Zero reported vulnerabilities in either audit.|

The initial unit run passed 285 of 286. INT-50 tried to create a duplicate after restore to simulate later edits. The revised fixture asserts duplicate rejection and makes a distinct edit before testing rollback denial. No rollback assertion was removed. Early policy probes misidentified a wrapped select and the invoice snapshot button. The final locators use the actual accessible names. Focused probes and both full runs passed without increased timeouts or forced interaction. No supplemental checks are counted as extra unique tests.

## Historical delivery rerun · 2026-12-26


Production source matched the approved c99ba51 baseline. Added tests/business-configuration.test.mjs at f6d1ee1. Repeated the install and commands below using new temporary output directories, the same Ubuntu compatibility configuration and zero retries. Ran the extra seasonal case with --workers=2 --retries=0 --repeat-each=3 -g "previous revision restores seasonal".

|Gate|Delivery result|
|---|---|
|npm ci --include=dev, lint, typecheck, build and both audits|PASS, no reported vulnerabilities. Same esbuild allowScripts notice.|
|Unit tests|281/281, 245 existing plus BC-01–36|
|Full run one|348/348, Chromium 116, Firefox 116, WebKit 116, 8.8 minutes|
|Full run two|348/348, Chromium 116, Firefox 116, WebKit 116, 8.9 minutes|
|Separate repeats|Zoom 30/30, wildlife 60/60, seasonal 9/9|
|Local integration|INT-01–60 passed within the fixtures below, including three preview-only cases|
|Static and visual|99 public URLs, 44 assets, eight byte-identical screenshot comparisons and 19 visible localhost entry points|
|Responsive|195/195 layouts and 195/195 clicks, nine landscape touch journeys, six 200% zoom focus checks|
|F01|Independent Restore 310/310, revise 309/309. UX-15-003 has no intermediate step. Blank and direct duplicate handling 310/310.|
|F02 and F03|Signed exchange copy, storage, print and export checks, cancellation and historical EN/SI/TA states passed|
|F04 and C01|Wildlife passed unmodified. Direct navigation reproduced the same application and minimal HTML results as below.|

The supplemental scripts/verify-workspace-evidence.mjs exercise completed 310/310 distinct Chromium workflows with stored proof, final status, history and no automatic posting. scripts/verify-review-decisions.mjs also passed.

Unique total 629. Repetition and supplemental probes are separate. The first standalone Node file-level reporter displayed one file result. Direct execution and the full runner confirmed all 36 named cases individually. The initial ad hoc policy UI probe timed out looking for an Exempt draft after Preview had reset the form to Disabled. The shared EditorForm remounts inputs after success. On a fresh run we verified the reset value, reselected Exempt and entered the values before requesting review. Draft restoration and pending history both survived reload. The five mobile-width Chromium previews passed for progressive bonus, percentage royalty and inclusive, exclusive and exempt tax. See [usage notes](FINAL-FRONTEND-BUSINESS-CONFIGURATION.md).

## Retained correction baseline

Production code at `df036fd87a0b65d5a8f505879ddb639dc699d4f0`. All profiles used fictional browser-local records. Ubuntu 26.04.1, Node 24.22.0, npm 11.19.1 and Playwright 1.56.1. No product dependencies or checked-in runner settings changed.

## Reproduction

Use a clean dependency install and two independent runs on port 4281. The local Ubuntu compatibility launcher used the same [WPE setup](V8.6-TEST-EVIDENCE.md). The temporary config made project paths and server cwd explicit, added Vite preview --bypass-lock for a second preview, and selected the matching MiniBrowser through a wrapper setting its library paths. The three projects, Colombo clock, locale, viewports, 6,500 ms action timeout, assertions, failure tracing and retry policy stayed intact.

```bash
npm ci --include=dev
npm run lint
npm run typecheck
npm test
npm run build
export PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64
export LD_LIBRARY_PATH=/tmp/bk-browser/runtime/usr/lib/x86_64-linux-gnu
for run in one two; do
  npm run e2e -- --workers=2 --retries=0 --config=/tmp/bk-browser/v83.ts --output=/tmp/bkl-$run-traces
done
npm run e2e -- --workers=1 --retries=0 --config=/tmp/bk-browser/v83.ts --repeat-each=10 -g 'product photo enlarges' --output=/tmp/bkz-zoom-traces
npm run e2e -- --workers=2 --retries=0 --config=/tmp/bk-browser/v83.ts --repeat-each=20 -g 'birds take turns' --output=/tmp/bkz-birds-traces
npm audit
npm audit --omit=dev
git diff --check
```

Temporary paths describe this host. On supported hosts use the repository config and bundled browsers directly.

## Results

The first focused unit run passed 24 cases. Focused browser checks passed 9/9 and the expanded multilingual case passed on all three engines. The first full unit invocation stopped at account.test.mjs because its VM removes imports and lacked the new resolver. Bound the actual orderStatus function in that fixture. No assertion was removed. A fresh install and complete rerun followed.

Before the last receipt formatting adjustment the two browser runs passed 348/348 each. A manual exchange exposed negative zero on the original receipt when points were unused. Added strict zero checks and explicit browser text coverage. Reinstalled, rebuilt and repeated all gates. On that final application build, the first pair of browser runs passed 348/348 and 347/348. The single failure was WebKit completion.spec.ts, previous revision restores seasonal settings, at guest.reload() with “Frame load interrupted”. Chromium and Firefox both passed 116/116, WebKit 115/116 on the second run.

The trace shows the explicit guest reload starting about 35 ms after the confirm click completed. The document request was interrupted. storefront/start.ts also requests a reload on the liveRevision storage event for this idle guest. The test was issuing navigation without first observing the cross-tab publication. Added a guest readiness assertion and require the automatic festive state and load before the original manual reload and persistence check. This change is test-only (e633d94). Three focused repetitions per engine passed 9/9 with zero retries before the following two full runs. It removes overlapping navigation from the test without changing timeouts or product code. This failure differs from both the wildlife timeout and the C01 crash.

|Gate|Result|
|---|---|
|Install, lint, strict TypeScript, production build|PASS. npm warned about esbuild postinstall allowScripts. No permissions or lockfile changes.|
|Node|245/245 including eight new tests, zero skips|
|Full browser run 1|348/348 in 8.8 minutes, 116 per engine|
|Full browser run 2|348/348 in 8.8 minutes, 116 per engine|
|Independent photo zoom|30/30, ten per engine|
|Independent wildlife|60/60, twenty per engine|
|Both npm audits|Zero reported vulnerabilities|
|Public static preview|99 distinct titles and descriptions, 36 Product, 30 CollectionPage, 30 WebPage and 3 WebSite JSON-LD records. Canonical, alternate links, metadata, sitemap and 44 referenced assets checked. Admin and offline noindex passed.|

The unique total is 237 + 8 Node cases and 3 × (113 + 3) browser cases = 593. Repeated executions are excluded. The full suites include keyboard interaction, deferred download recovery, offline catalog, offline POS, visual comparisons, publishing and the 310-workspace routing loop. Rule assertions and operational fixtures supplement routing.

## F04 · wildlife

In the independent WebKit failure trace the Light choice resolved and reached “performing click action” about 42 ms after call start. There was no “click action done” before timeout at about 6.51 seconds. The prior observation showed Light selected. No interception or detached-element retry was reported. The wildlife layer and descendants have pointer-events disabled. ThemePicker uses the mounted trigger, invokes chooseTheme on selection, closes the picker and returns focus. Outside handlers use abortable listeners. The test exercises real theme switches and reduced motion.

Both runs and every focused repeat passed unmodified. Scheduling, main-thread contention and engine dispatch remain possible but unproven. Retain failure traces on subsequent runs. There is no demonstrated root cause and no claim of a permanent fix.

## Responsive and preview evidence

The first control sweep before the zero formatting fix passed 194/195. WebKit 430 px timed out after 9,500 ms navigating to the Sinhala Black Tea product before DOMContentLoaded. No click had been dispatched. The entire independent final sweep passed unchanged, including this navigation. No cause established. This remains a timing risk.

On the final production preview, load /, /si/?theme=dark, /ta/, /ta/guide/tea/?photos=1 and /si/product/ceylon-black-tea/ with reduced motion. For each engine use widths 320, 360, 375, 390, 412, 430, 768, 820, 1024, 1280, 1366, 1440 and 1920. Use height 844 below tablet, 1024 and 1180 at 768 and 820, then 900. After fonts and view readiness check document width, dialog/card overflow, completed broken images and assistant collisions. A separate sweep clicks home CTA, photo or Add and waits for catalog, zoom or bag respectively.

- 195/195 layouts, 195/195 clicks. Minimum observed target heights were 46 px on home, 50 on product and 107 on comparison. Firefox logged autoplay warnings in 65 views and 13 font preload warnings. No other recorded layout-probe errors. Sound remains user-controlled.
- Normal motion, dark landscape touches at 740×360 TA, 640×320 SI and 844×390 EN across three engines added two units in 9/9 cases. Chromium 200% zoom with 683 CSS pixels from 1366 restored focus in light and dark across all three languages. The small portrait SI 320×640 and TA 360×740 actions were covered by zoom.spec.ts.
- Eight reduced-motion Chromium screenshots matched the retained V8.8 screenshots byte-for-byte. EN and SI home 390×844, TA home and Tea 412×823, Cinnamon 1280×900, two small localized product dialogs and the photo reader 390×844. SI home and TA product were dark.
- The existing localhost:4310 preview served the new build. Root HTML matched dist and the saved candidate matched dist recursively. HTTP 200 and visible UI for the three homes, Tea and Cinnamon categories, Ceylon Black Tea, Tea guide, its photos query, admin, site and catalog editors, POS, operations, FAQ, orders and inventory. Chromium independently exercised nine public paths including both photo links and demo checkout at 390 and 1440 px.
- Rechecked bank cancellation and wallet against the same order ID, invoice print visibility, FAQ recovery and the exchange receipt. The sales CSV contained 1150, signed −1150 and the replacement sale. Its spreadsheet text guard on the negative field was retained. Operations storage was identical before and after export. Unused adjustments displayed Rs. 0.

## C01 · direct navigation

On Ubuntu 26.04.1 open Tea, choose the first tea, increment to two, add, increment to three, reload, confirm three, then use page.goto for Tea. In separate contexts intercept all requests with a local HTML paragraph, pushState to the product URL, reload and navigate directly to Tea. Each trial used a fresh context.

|Engine|Application|Minimal HTML|
|---|---|---|
|Chromium 141.0.7390.37|3/3 passed|3/3 passed|
|Playwright WebKit 26.0 WPE|3/3 crashed|3/3 crashed|
|Playwright WebKit 26.0 GTK|3/3 crashed|3/3 crashed|

Both WebKit launchers emitted a crash event and “page.goto: Page crashed” at the second direct navigation. The same engine build under two ports is not two independent OS versions. The minimal control requires no storefront. Keep this environment limitation open separately from F04, the 430 px navigation timeout and the seasonal test race. No physical Safari conclusion.

## Integration evidence

The following table links the prior INT fixtures to the rerun tests. A pass covers only the stated local outcome. Grouped assertions can cover several scenarios. Register evidence, previews, reversals and posted local transactions are distinct. See [original fixture detail](V8.6-INTEGRATION-EVIDENCE.md) for preconditions and expected values.

Line references below use the closure checkout. In the requirements register, current N references are Node test line numbers and E references are browser scenario ordinals in operations86. Historical columns retain their original numbering.

|ID|Scenario|Evidence rerun|Outcome|
|---|---|---|---|
|INT-01|Create while paused, publish, enable, reopen → Only released products listed|e2e/availability.spec.ts|PASS|
|INT-02|Disable, publish, follow saved path → No bypass|e2e/availability.spec.ts + e2e/routing.spec.ts|PASS|
|INT-03|Publish 2000, open, add, sign in → Active 20% applies throughout|e2e/business.spec.ts|PASS|
|INT-04|Receive BULK-84 twice and inspect → Single usable receipt|tests/bimketha-frontend-flows.test.mjs:195|PASS|
|INT-05|Reserve nine 100 g packs, one reject, 30 g waste, review and release → 1030 g committed, nine sellable only on release|tests/bimketha-frontend-flows.test.mjs:195|PASS|
|INT-06|Quote five, accept, dispatch, receive → Preserve lot and avoid duplicate receipt|tests/bimketha-frontend-flows.test.mjs:195 + tests/bimketha-frontend-flows.test.mjs:116|PASS|
|INT-07|Sell two at 600, tender 1000 cash and 400 electronic → Total 1200, change 200|tests/bimketha-frontend-flows.test.mjs:116|PASS|
|INT-08|Reverse twice and close → Restore once|tests/bimketha-frontend-flows.test.mjs:116|PASS|
|INT-09|Submit BK-A and stale submission → One reservation|tests/bimketha-frontend-flows.test.mjs:44|PASS|
|INT-10|Cancel → Release once|tests/bimketha-frontend-flows.test.mjs:44|PASS|
|INT-11|Try bad ref then TEST-84. Review sample order in order desk → Correctable input, then reviewed payment|e2e/business.spec.ts + e2e/flows.spec.ts + tests/ui.test.mjs:118 + tests/operations.test.mjs:108|PASS|
|INT-12|Approve, dispatch, deliver → Delivery earns 12|tests/bimketha-frontend-flows.test.mjs:75|PASS|
|INT-13|Reject self referral, deliver then refund → 50 referral points once, reverse on refund|tests/operations.test.mjs:108|PASS|
|INT-14|Attribute 1200 and deliver → 5% clears once|tests/bimketha-frontend-flows.test.mjs:96|PASS|
|INT-15|Request return, approve, refund → Reverse eligible rewards only at refund|tests/bimketha-frontend-flows.test.mjs:75 + tests/bimketha-frontend-flows.test.mjs:96|PASS|
|INT-16|Approve, switch owner, return, suspend → Only active owner sees outlet|tests/ui.test.mjs + tests/partner-boundaries.test.mjs|PASS|
|INT-17|Repeat role approval and switch → Restrict agent panel|tests/ui.test.mjs + tests/partner-boundaries.test.mjs|PASS|
|INT-18|Enable then disable second fixed 350 offer → Best eligible offer, no stacking|tests/sales.test.mjs|PASS|
|INT-19|Compare end minus 1 ms to exact end → End exclusive|tests/sales.test.mjs|PASS|
|INT-20|Publish Island test with media, conflict saved drafts, cancel publish → Use published revision only|e2e/startup.spec.ts + e2e/business.spec.ts|PASS|
|INT-21|Save sample address, choose A. Sample, submit transfer → Recipient preserved|e2e/flows.spec.ts|PASS|
|INT-22|Prepare twice, switch, return, explicitly collect → One due item for owner without automatic order|tests/operations.test.mjs + tests/flows.test.mjs:191 + e2e/flows.spec.ts|PASS Explicit member action, no autonomous purchase|
|INT-23|Reply Ready, repeat → Single answer|tests/operations.test.mjs:355|PASS|
|INT-24|Reject card, charge cash, attempt offline reconcile, reconnect twice → One debit, one reconciliation|tests/bimketha-frontend-flows.test.mjs:151 + e2e/flows.spec.ts|PASS|
|INT-25|Hold, recall, lift temporary hold, try allocation → Recall still blocks sale|tests/bimketha-frontend-flows.test.mjs:195|PASS|
|INT-26|Switch, read saved bag and favourites and partner view → No cross-member records|e2e/completion.spec.ts + tests/flows.test.mjs:90 + tests/operations.test.mjs:414 + tests/ui.test.mjs + tests/partner-boundaries.test.mjs|PASS|
|INT-27|Try excess issue under hold, release hold, record one damaged → Prevent negative stock and retain lot|tests/bimketha-frontend-flows.test.mjs:195|PASS|
|INT-28|Approve return, refund with and without restock → Restock only when selected|tests/bimketha-frontend-flows.test.mjs:75 + tests/bimketha-frontend-flows.test.mjs:96|PASS|
|INT-29|Change language and open offline pages → Correct language, names and price notice|e2e/shelf.spec.ts|PASS|
|INT-30|Explicitly post, try maker approval, switch to Accounts, approve and replay → Separate review, one journal|tests/decisions.test.mjs:228|PASS|
|INT-31|Apply −2, stale and fresh +1 → Independent approval with movement|tests/operations86.test.mjs:71 INT-31 independent lot count, stale review, surplus and shortage|PASS|
|INT-32|Attempt allocation of two → Quarantine unavailable|tests/operations86.test.mjs:89 INT-32/33 damaged units unavailable through return and inspection, explicit release once|PASS|
|INT-33|Return, receive and explicitly release → No automatic availability|tests/operations86.test.mjs:89 INT-32/33 damaged units unavailable through return and inspection, explicit release once|PASS|
|INT-34|Try checkout, enable site, collect two → Correct desk only, one reservation|tests/operations86.test.mjs:130 INT-34 optional branch handover holds HQ units once|PASS|
|INT-35|Assign Fast, retire, add two stops and deliver → Retain rate, protect route|tests/operations86.test.mjs:142 INT-35 courier snapshot, two checkpoints and delivery + tests/operations86.test.mjs:778 assigned outlet only after courier reassignment, checkpoint and proof|PASS|
|INT-36|Fail, receive return and inspect → Hold until inspection|tests/operations86.test.mjs:161 INT-36 failed route is isolated until inspected and refunded|PASS|
|INT-37|Scan sample QR then refund. Repeat offline and reconcile. → No automatic commission|tests/operations86.test.mjs:177 INT-37 code and QR, self denial, disabled mode, refund estimate and suspended agent + tests/operations86.test.mjs:959 INT-37 offline agent estimate and reversal net to zero after receipt review|PASS Estimate only|
|INT-38|Dispute 50, investigate and approve → Retain statement snapshot|tests/operations86.test.mjs:217 INT-38 dispute changes net once without changing the approved statement|PASS|
|INT-39|Reserve and approve 300 → No excess or duplicate expense|tests/operations86.test.mjs:234 INT-39 petty cash reserves pending spend and reconciles through the journal + tests/operations86.test.mjs:708 agent expense reimbursement matches reviewed float and one drawer payment|PASS|
|INT-40|Issue matched invoice then allocate 1,000 → No double exposure|tests/operations86.test.mjs:246 INT-40 credit includes commitments once, then pending and approved partial payment + tests/operations86.test.mjs:294 Trade rates are private, with minimum, quote snapshot and credit statement|PASS|
|INT-41|Approve handoff, confirm as buyer and reuse → One buyer order|tests/operations86.test.mjs:326 INT-41 scoped agent handoff posts one buyer order, ranking drops after refund|PASS|
|INT-42|Try early issue, approve, issue and return → Issued lot and one reversal|tests/operations86.test.mjs:360 INT-42 sample lot issuance and reversal once, scoped follow-up dismissal|PASS|
|INT-43|Overlap M1, then same worker, reschedule and cancel → Enforce both resources|tests/operations86.test.mjs:389 INT-43/44 versioned source, combined capacity, staff and machine reservations|PASS|
|INT-44|Receive second lot, move first → Apply combined occupancy|tests/operations86.test.mjs:389 INT-43/44 versioned source, combined capacity, staff and machine reservations|PASS|
|INT-45|Assign A, then suspend and attempt decision → Recheck at posting|tests/operations86.test.mjs:20 INT-45 / INT-58 assigned transaction refuses peers, expiration and suspension at posting + tests/operations86.test.mjs:868 delegation enforcement covers settlements, disputes, voucher and settings decisions|PASS|
|INT-46|Create overlapping category campaign → Warn and prevent conflict|tests/operations86.test.mjs:497 INT-46/47 campaign conflict, best price, one redemption, refund history|PASS|
|INT-47|Try better offer and low spend. Redeem and refund. → Single redemption, attributed net|tests/operations86.test.mjs:497 INT-46/47 campaign conflict, best price, one redemption, refund history + tests/operations86.test.mjs:899 campaign eligibility follows explicit consent at redemption|PASS|
|INT-48|Disable buyer coupons then restore → Only selected member affected|tests/operations86.test.mjs:526 INT-48 access rollback is account specific|PASS|
|INT-49|Render Sinhala, deliver Tamil before and after consent → Require valid placeholders and consent|tests/operations86.test.mjs:537 INT-49 localized templates require consent, valid placeholders and unique delivery|PASS|
|INT-50|Export, tamper, restore, interrupt, undo → Integrity and stale protection|tests/operations86.test.mjs:559 INT-50 safe settings export, tamper, conflict, quota interruption, rollback + tests/operations86.test.mjs:798 INT-50 local profile checkpoint swaps records and undo atomically, stale, quota and corruption protected|PASS Local checkpoint separate from Git backup|
|INT-51|Inspect timeline and linked activity after order → Own payment and order only|tests/operations86.test.mjs:432 INT-51 account links order and payment, separate shopper sees no shared event + tests/operations86.test.mjs:829 customer review combines payment, ticket, loyalty, reversal and membership without cross-account leakage|PASS|
|INT-52|Create variant, duplicate, stock and sell → Independent inventory|tests/operations86.test.mjs:437 INT-52 pack variants inherit independently, start empty and sell from their own balance|PASS|
|INT-53|Reject, revise, approve and repeat → Publish approved selection only|tests/operations86.test.mjs:451 INT-53 optional review preserves prior link through rejection and publishes once|PASS|
|INT-54|Suspend current shift, attempt charge and reactivate → Deny inactive terminal|tests/operations86.test.mjs:195 INT-54 suspension blocks an existing shift and duplicate registration + tests/operations86.test.mjs:755 terminal reassignment requires closure and reconciliation with local timestamp|PASS|
|INT-55|Calculate 5% of 1,200 and save another draft → Shared non-posting preview|tests/operations86.test.mjs:588 INT-55/56/57/60 shared non-posting revisions, thresholds and isolated tax|PASS Preview only. Demo reviews covered separately. No financial posting|
|INT-56|Compare 900 and 1,200 → Apply eligible bands only|tests/operations86.test.mjs:588 INT-55/56/57/60 shared non-posting revisions, thresholds and isolated tax|PASS Preview only. Demo reviews covered separately. No financial posting|
|INT-57|Preview inclusive, exclusive and exempt → No checkout change|tests/operations86.test.mjs:588 INT-55/56/57/60 shared non-posting revisions, thresholds and isolated tax|PASS Preview only. Demo reviews covered separately. No financial posting|
|INT-58|Advance one day and attempt direct posting → Expiry respected|tests/operations86.test.mjs:20 INT-45 / INT-58 assigned transaction refuses peers, expiration and suspension at posting + tests/operations86.test.mjs:868 delegation enforcement covers settlements, disputes, voucher and settings decisions|PASS|
|INT-59|Merge, correct, archive and rerun scan → Preserve evidence and revalidate|tests/operations86.test.mjs:609 INT-59 merge duplicate legacy lead, preserve source, revalidate and deny replay + tests/operations86.test.mjs:909 INT-59 block orphaned documents, quarantine broken links and correct missing fields|PASS|
|INT-60|Revise rate, change zone and restore through review → Keep historical amounts|tests/operations86.test.mjs:588 INT-55/56/57/60 shared non-posting revisions, thresholds and isolated tax + tests/operations86.test.mjs:848 reviewed display settings propagate and roll back without editing orders|PASS|
