# Owner decisions

## Delivery disposition

No demonstration configuration changes or activation were authorized. Keep all prior settings. D01–D03 retain NEEDS_BUSINESS_DECISION for four references. [BC-01–36](FINAL-FRONTEND-BUSINESS-CONFIGURATION.md) records the supported previews and unimplemented options separately. D04–D14 remain provisional and apply only to their documented local flows.

|Decision|Rechecked boundary|
|---|---|
|D04|Manual withdrawal review and available commission checks. No new payout policy.|
|D05|Independent settlement and adjustment decisions, including delegation constraints.|
|D06|Prior guidance drafts retained and stale save denied. No customer terms published.|
|D07|Lot linkage and recall coverage applies to sample evidence only.|
|D08|Partial difference preview and independent review without automatic replacement. Full receipt reversals retained.|
|D09|Existing point, referral and 5% commission examples remain distinct from bonus previews.|
|D10|Assigned outlet, cashier restriction and expired grant cases retained.|
|D11|Offline cash-only limits and once-only reconciliation retained.|
|D12|INT-34 checks the optional handover without double reservation.|
|D13|INT-37 covers code/QR attribution and reversible offline estimates.|
|D14|INT-40 covers commitments and payments. Credit limits remain advisory.|

Evidence includes tests/operations86.test.mjs, tests/bimketha-frontend-flows.test.mjs, tests/business-configuration.test.mjs and the [integration register](FINAL-FRONTEND-REGRESSION.md). These checks do not imply that every proposed configuration option exists.

## Pending owner inputs

All 14 decisions remain unapproved. Preserve current demo defaults pending explicit owner review. Only D01–D03 block the four requirement IDs below. D02 covers both sides of one revision.

|ID|Local demonstration|Owner decision needed|
|---|---|---|
|D01 · UX-05-025|Disabled, fixed, threshold or progressive bonus preview|Define qualifying fulfilled sales, period, thresholds, rates, cap, return window, reversals and approver.|
|D02 · UX-06-035 and UX-12-033|One dated fixed, percentage or tiered royalty preview for member and HQ|Agree turnover basis, exclusions, deductions and refunds, tiers, fee, settlement interval, due date, offsets, receivable treatment and sign-off.|
|D03 · UX-13-011|Isolated inclusive, exclusive or exempt tax preview|Obtain jurisdiction, taxable items, rates, evidence for exemptions, effective dates, rounding, invoice disclosure and return treatment.|
|D04|Manual commission review, available balance checks|Confirm clearing delay, holds, payout approval and reversal handling.|
|D05|Independent statement review|Confirm settlement cycle, deductions and dispute authority.|
|D06|Separate unpublished delivery and refund guidance|Approve service areas, timing, charges, cancellation and return criteria and final customer copy.|
|D07|Current approved copy and fictional lots|Supply verified batch details and provenance rights before replacing demonstrations.|
|D08|Partial estimate review only, full reversal retained|Approve tender allocation, discounts, rewards, restock, differences and approval threshold.|
|D09|One point per eligible 100, referral 50 at 1,000, agent 5%, tiers 250 and 1,000|Confirm exclusions, expiry, clawbacks and prospective changes.|
|D10|Existing local role and outlet presets|Approve permissions, separation of duties and delegation periods.|
|D11|Cash only, at most 25,000 per sale and ten pending receipts, no offline discount or redemption|Confirm exposure and exception process.|
|D12|HQ collection default, explicitly enabled handover sites|Agree responsible stock location, uncollected goods, liability and release timing.|
|D13|Optional POS receipt attribution with reversible estimate|Confirm online and offline eligibility, commission basis, self-referral rules and clearance.|
|D14|Advisory limits, negative availability visible|Approve credit terms, aging, enforcement and override authority.|

INT-55 checks a dated royalty preview of 60 on 1,200 at 5%, retaining prior values after editing. INT-56 checks zero below threshold and a progressive sample of 70. INT-57 checks inclusive net 1,000, exclusive total 1,050 and exempt zero. These are isolated fixtures in tests/operations86.test.mjs. The Policies desk exercises configurable drafts. Preview acceptance confers no authority to post financial entries, apply tax to checkout or issue rewards.
