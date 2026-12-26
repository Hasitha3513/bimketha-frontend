# Local business configuration review

Both owner flags are NO. This review added tests and evidence only. No rate, approval, scope, historical record, permission or user preference changed. All examples use disposable fictional data. Commercial approval, posting and statutory compliance remain outside this acceptance.

## How to inspect an existing configuration

1. In a disposable browser profile open [Operations](http://localhost:4310/admin.html#operations) as the head office demo operator. Select **Policies**. Staff presets have a restricted set of tabs.
2. Select Bonus, Royalty or Tax. Set the mode, whole-number sample inputs, From and Through dates and Sample basis. Use **Next → Preview → Calculate**. The form uses the period end. Preview shows basis, net, adjustment and total. Rates in the current applicable percentage modes are whole numbers between 0 and 100. Threshold and Progressive require a positive threshold.
3. After Calculate the shared form resets to defaults or the selected revision. Re-enter and check the desired mode and values before submitting. **Save draft** creates a revision. **Request approval** asks for confirmation and creates a pending preview only. Neither operation activates a plan. Open history to **Edit copy** or **Restore as draft**. Compare the displayed inputs on separate revisions. No automatic approval, revision diff, in-place overwrite or automatic fee deduction is provided.
4. For royalties, [Partners](http://localhost:4310/admin.html#applications) is the demo membership desk. An approved outlet owner can open My account → Partner workspace → outlet name / Inventory and staff. Both views render the same Royalty component. It selects the newest pending royalty and sums signed local sales in that outlet and date range. A negative total calls for review.
5. The separate Delivery and refund guidance section saves unpublished text with a stale revision check. **Operations → Recovery** handles preview backups in an empty policy workspace. Restored revisions are drafts. Keep the prior profile and records intact.

The shared sources are governance/policy.ts, governance/Policies.tsx, governance/restore.ts, partners/agent.ts and partners/Network.tsx under src/features. orders/fulfillment.ts owns commission and loyalty defaults. finance/reconciliation.ts and finance/adjustments.ts retain independent settlement review. Saving a workspace record never constitutes commercial authorization.

## Scope of the 36 regression cases

Run `node --import tsx tests/business-configuration.test.mjs` or `npm test`. All 36 test cases passed on the local implementation. A boundary result confirms the current restriction. It leaves the requested capability pending. These are independent test cases, not additional inventory rows.

|Cases|What was exercised|Limit|
|---|---|---|
|BC-01, 02|Disabled at three bases, fixed 400 inside period and zero after|No automatic payout|
|BC-03|Unsupported whole-tier mode rejected without saving|Whole-amount bands pending|
|BC-04, 05|Marginal 5% then 10% at 1,000 gives 70 on 1,200. Threshold 999/1,000/1,001 gives 0/5/5|One threshold only|
|BC-06|Upper percentage validated independently of the amount|No bonus cap|
|BC-07, 08|Delivered eligible amount, cancellation, pending, date and refunded exclusions. Preview falls from 190 to 70|No separate reversal ledger|
|BC-09, 10|Repeated calculation has no writes. Older rates stay intact|No posted calculation or closed-period registry|
|BC-11–13|Disabled, fixed and editable percent. 100,000 at 5% gives 5,000|No automatic deduction|
|BC-14|Combined mode rejected|No fixed plus percent mode|
|BC-15, 16|Marginal 120 on 1,700. Rendered shared pending plan unaffected by a later draft|Common component checked, no independent contract approval|
|BC-17|Separate outlet bases 1,000 and 2,500 on the same plan|No franchise-specific agreement|
|BC-18–20|Original revision retained, signed refund reduces preview to 4,500, negative turnover flagged, no journal or render write|No automatic settlement|
|BC-21–24|Fictional 10% inclusive 1,100 gives 1,000 net. Exclusive 1,000 gives 1,100. Exempt, disabled and zero tested|Isolated sample only|
|BC-25–27|Invalid percentages, both date endpoints, reversed dates, inclusive rounding to 9.09 and 0.91|No statutory interpretation|
|BC-28|Preview leaves product and category intact|No tax assignment by product or category|
|BC-29, 30|Historic tax retained. Pending preview leaves real simulated checkout at 1,200|No live tax or invoice mutation|
|BC-31, 32|Stored draft independent of edits, invalid calendar date refused|Input rejection only. Reviewer rejection with reason pending|
|BC-33|Request remains pending without implicit approval|Independent commercial approval pending|
|BC-34, 35|Non-posting restore, stale backup and stale guidance refused|Append-only plan copies have no edit-in-place lock|
|BC-36|Cashier cannot submit policies or guidance|Local role demo only|

## Remaining decisions

D01 lacks the proposed multi-band and fractional-rate schedule, selectable whole-amount calculation, separate percent mode, monthly target, cap, agent-specific rules, final approval and reversal records. D02 lacks individual fee-free contracts, combined fees, minimum and maximum amounts, period-specific agreement and statement approval. D03 lacks tax identity and naming, SKU/category assignments, an invoice-specific policy preview and approval. The current policy desk does not provide an activation/reset workflow or general unsaved-edit guard. These capabilities were not enabled under the NO instruction. See the [decision register](FINAL-FRONTEND-OWNER-DECISIONS.md) for D04–D14.
