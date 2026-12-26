# Configurable demonstration policies

BIMKETHA-FINAL-CLOSURE authorizes local simulation only. No rule starts active. Nothing in this desk pays agents, deducts franchise fees, publishes customer terms, modifies checkout or posts a journal.

## Operate the desk

1. Open [Head office → Operations](http://localhost:4310/admin.html#operations) and choose **Policies**. Use fictional data. The operator is a simulated role.
2. Choose Bonus, Royalty or Tax. Set a name, reference or tax identifier, description, inclusive dates, mode and assignment. Use whole LKR inputs and percentage rates from 0 to 100 with at most two decimal places. A zero cap means no cap.
3. Leave **Next** on **Preview**. Enter a sample basis and optionally a refund no larger than the basis. **Calculate** evaluates terms at period end. Correct invalid fields in place. The form keeps its selection and entries after repeated calculations. Changes invalidate the previous policy result. Use **Reset** deliberately. Save before navigating away.
4. Choose **Save draft** and calculate again. Expand the new history row. **Submit for review** as its maker or use **Request approval** directly from the editor. Switch **Review as** to a different eligible Reviewer, Manager or Accounts operator. Supply a reason and approve the demo or reject it. Approval allows a dated calculation only. A cashier cannot authorize a policy.
5. **Edit copy** starts from previous terms. **Restore as draft** creates a new linked revision. Previously reviewed revisions remain intact. For legacy rows without a maker, use a new copy. Refresh stale data before resubmitting. A separate portable settings restore imports terms as drafts into an empty workspace.
6. Select a date in the approved preview. Save a snapshot only after checking the subject and values. Duplicate invoice identifiers and overlapping periods for the same subject and kind are blocked. Use the frozen terms to preview adjustments. A later approval never rewrites that snapshot. These controls use the local browser profile.

## Results and checks

|Reference|Rules and independent examples|Tests|
|---|---|---|
|UX-05-025|Disabled, fixed, percent, threshold, monthly target, whole or progressive. Approved active agents only. Choose eligible sales or order total. Use delivered attributed orders by order date in the selected Sri Lankan calendar month clipped to the validity window. Exclude cancellations and refunds. A member assignment overrides a general plan. Apply minimum sales then the cap. Commission remains separate at the demo 5%.|BC-01–10, monthly and snapshot tests, INT-56|
|UX-06-035 and UX-12-033|Both views use the same agreement and signed outlet journal. Select approved franchise and optionally an active outlet. Outlet beats franchise, then general terms. Fixed and combined fees use monthly periods. Other modes also allow agreement dates. Disabled and royalty-free remain zero. Apply the minimum and cap to eligible charges. At 5%, 100,000 gives 5,000. A refund of 10,000 gives 4,500 and a change of −500. Adding a fixed 2,000 to the original fee gives 7,000.|BC-11–20, shared rendering, owner isolation, refund and frozen history tests, INT-55|
|UX-13-011|Use fictional tax IDs. Invoice beats product, then category, then all. Latest approved matching revision breaks ties. Inspect the conflict warning before freezing. 10% exclusive on 1,000 gives tax 100 and total 1,100. Inclusive 1,100 gives net 1,000 and tax 100. Disabled, zero and exempt add nothing. Monetary tax rounds to cents.|BC-21–30, assignment and invoice snapshot tests, INT-57|

Bonus tier starts in LKR are 0, 100,000, 250,000, 500,000 and 1,000,000 at editable 0%, 0.5%, 1%, 1.5% and 2%. The whole-amount method at 300,000 applies 1% to all sales for 3,000. The marginal method adds 750 on the second band and 500 on the third for 1,250. Starts must increase strictly from zero.

HQ sees outlet calculations under Royalty. The signed-in approved franchise uses its partner workspace → owned outlet → **Inventory and staff**. The shared component filters by current owner and shows the current agreement and eligible saved statements. Pending requests stay in head office. This is a demonstration UI boundary. Real enforcement requires trusted identity and server authorization.

The service code is in src/features/governance/{policy,statements,restore}.ts. Policies.tsx and Statements.tsx render the desk. partners/Network.tsx supplies the franchise view. BC-31–36 cover revision and role protections. The additional round-trip test retains editable bands and blocks duplicate updates. Run `node --import tsx tests/business-configuration.test.mjs` for 41 checks. The three journeys in e2e/policies.spec.ts verify validation, repeated Calculate, duplicate drafts, review, restoration and reload on Chromium, Firefox and WebKit. Full results are in [regression evidence](FINAL-FRONTEND-REGRESSION.md).
