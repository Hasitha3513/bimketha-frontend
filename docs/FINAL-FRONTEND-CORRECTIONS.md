# Final frontend corrections

Local branch `fix/frontend-final-acceptance` starts at V8.8 `5bcdf41dc8fd05d3c3696a47ec00db52cf60a200`. The independent sign-off inventory, probes, integration register and prior V8.4–V8.8 reports are historical evidence. The [new matrix](FINAL-FRONTEND-REQUIREMENTS.csv) separates that evidence from the recheck. Use fictional records in a fresh browser profile.

## Recovery and preservation

The initial working tree was clean. The ten original local tips were inventoried before branching. The initial `--all` bundle in sibling folder `frontend-history-6wG4K2Go` is `bimketha-20261226-074056.bundle`, SHA-256 `fc27bb35181ec0462842384c00a3d1da052e2dfe4353f5ebd67836909894ab65`. Verification included repository integrity, bundle verification, isolated mirror restore, full fsck, comparison of all branch tips, HEAD and containment of all 74 unpublished commits (19 + 22 + 24 + 4 + 5 across V8.4–V8.8). Older backups remain separate.

For the post-commit bundle see the delivery record and adjacent branches.txt, unpublished.txt, digest.txt and verification.txt. Recheck with `git bundle verify <bundle>`, `git clone --mirror <bundle> <new-empty-path>`, `git -C <new-empty-path> fsck --full` and compare `git for-each-ref --format='%(objectname) %(refname)' refs/heads` against the recorded inventory. Bundles exclude uncommitted files, browser storage and live services. Both copies on this device share its hardware risk.

## F01 · editable record conflicts

In UX-15-003 create FAQ A, archive it, save identical B and restore A. Previously two drafts survived reload. The same gap applied after advancing a row and returning it for correction. In records/directory.ts, upsert and transition read the current snapshot, enforce revisions and apply the same check to the resulting editable stage inside a synchronous storage transaction. The key preserves workspace, linked reference, owner, due date and ordered trimmed values, including case. The same ID is excluded. Existing lifecycle permissions, approval gates and posting paths remain in place.

The error identifies the conflicting entry. Edit or archive it and retry from current data. Workspace.tsx flags existing conflicts without merging or deleting them. New archives remember their originating stage separately from rejection reasons. Older archives still use the former stage field. Evidence lost before this correction cannot be reconstructed. This is local conflict protection without distributed locking.

See tests/workspace-lifecycle.test.mjs for per-screen fixtures, whitespace, self-edits, failed storage writes, unchanged snapshots, linked tasks, history, stale repeats, distinct owners, legacy collisions and valid recovery. The independent probe creates a fresh record per operation and checks the specific duplicate error. UX-15-003 moves directly from Draft to Published, with no intermediate correction path.

## F02 · reversal receipts

Open a shift, sell SKU-1 with a 100 discount, then exchange against that receipt, reload and select the reversal in Daily sales and receipt copies. Previously the reversal printed zero discount. pos/register.ts now snapshots original adjustment magnitudes. pos/receipt.ts signs each component, checking gross plus adjustments against the stored net. The example is −1,250 + 100 = −1,150 LKR. A 1,200 gross with 100 discount and 10 points reverses as −1,200 + 100 + 10 = −1,090. Existing points value is unchanged.

For missing fields use the linked same-outlet transaction with opposite net, including across dates. Missing or inconsistent evidence is explicitly flagged. Current prices are never used. Terminal.tsx shares the calculation between preview and history. Station.tsx and admin/admin.css separate the copy from the current receipt in print media. Finance/Reports uses the original signed sale field, without reapplying adjustments. No second stock, drawer, journal, reward or attribution operation is issued by viewing a receipt. The regression checks include stored state equality, original and legacy records, changed catalog prices, missing history, cash, card, QR, split and credit. Print verification covers browser print media and invocation, not physical paper.

## F03 · payment history

Submit a demo bank order, cancel before approval and open Wallet after reload. Stage 4 alone previously produced Rejected. orders/status.ts now checks cancellation and claim evidence and keeps payment, cancellation and refund dimensions available to customer, delivery, order and customer-timeline views. An unpaid cancellation reads Cancelled. Reviewer rejection remains Payment rejected. Pending and declined requests retain confirmed payment. An approved paid cancellation shows both cancellation and refund. Delivery stages remain separate.

tests/bimketha-frontend-flows.test.mjs exercises actual transitions. e2e/recovery.spec.ts exercises the real unpaid cancellation and adds historical fixtures for rejection, review, correction, resubmission, confirmation, pending, approved and declined cancellation and completed refund in English, Sinhala and Tamil. No historical data migration or payment processing change is involved.

## WebKit

See the [regression log](FINAL-FRONTEND-REGRESSION.md) for F04 and C01. There is no engine-specific application workaround.
