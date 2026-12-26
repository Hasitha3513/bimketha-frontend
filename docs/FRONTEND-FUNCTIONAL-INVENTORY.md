# Frontend functional inventory

The [391-row register](FINAL-FRONTEND-REQUIREMENTS.csv) is the reference for roles, screens, workflow evidence, tests and production dependencies. The [sign-off](FINAL-FRONTEND-SIGNOFF.md) summarizes the 15 business areas. Counts exclude repeated checks.

|Surface|Included functions|
|---|---|
|Storefront|Guest catalog, localized search, product and guide dialogs, packages, comparisons, gifts, offers and shopping bag|
|Identity, account and checkout|Demo access, separated profiles, saved choices, orders, simulated tenders, refunds, rewards, invoices and service requests|
|Agents and franchises|Applications, leads, attribution, reviewed commissions, branch access, stock requests, signed turnover and settlement previews|
|Outlet POS|Shifts, split tenders, receipts, reversal, exchange, offline cash queue, drawer and reconciliation|
|Procurement, packaging and warehouse|Suppliers, receiving, inspection, lot ancestry, reservations, release, stock movement and recall|
|Wholesale, distribution and delivery|Quotes, dispatch, pickup, collection, returns and reviewed allocations|
|Head office and finance|Local journals, approvals, reporting, staffing, settlements, corrections and independent policy reviews|
|Marketing, academy, support and governance|Campaigns, courses, tickets, decision evidence, settings, audit history and recovery|
|Additional groups|See EXT-001 through EXT-010 in the register. These are tracked separately from the 381 originals.|

The [Policies desk](FINAL-FRONTEND-BUSINESS-CONFIGURATION.md) adds assigned agent incentives, shared franchise and HQ royalty statements and isolated invoice tax. These extend four existing references. They do not increase the denominator.

The static React 19 and strict TypeScript application uses Vite, feature folders and shared browser services. In a fresh profile, guest browsing works before the checkout gate. Choose the demo account for protected workflows. Use only fictional records. Storefront and admin must share an origin to see the same local data. Shared operations use synchronous browser storage transactions. IndexedDB and service-worker caches support local media and offline use. Never clear an existing profile to install or test.

Use the [README](../README.md) for installation, development, production build, preview and test commands. See [business controls](FINAL-FRONTEND-BUSINESS-CONFIGURATION.md), [integration evidence](FINAL-FRONTEND-REGRESSION.md) and [limitations](FRONTEND-KNOWN-LIMITATIONS.md).
