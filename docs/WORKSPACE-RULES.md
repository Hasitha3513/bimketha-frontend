# Admin workspace rules

In **Admin → Workspaces**, search for an ID or title. Each row lists the inputs used to evaluate its rule. The form also collects identifying fields and evidence. Try editing a draft to see whether it is eligible for the next step. A hold keeps the record available for correction.

All 310 workspaces support manual records, checks, review history, assignment and export. 36 have a local record picker when relevant data exists. 20 have an additional action that writes to a linked area after review. Some actions require a selected source or additional details. A finance submission can still require another operator to approve its journal.

**Record** means the workflow records a decision. Complete operational changes in the related tool where available. **Lookup** adds source values and checks them again on submission. **Action** adds an explicit button to apply the reviewed decision. Reviewing an entry alone never posts a transaction. All data and roles are local to this browser.

Each ID links to its TypeScript rule. See the [source lookups](../src/features/records/links.ts), [actions](../src/features/records/actions.ts) and [test cases](../tests/decisions.test.mjs). These are demonstration rules for business review.

## Marketing agent (39)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-05-001](../src/features/records/policies/agent.ts#L36) | Agent overview | Attributed sales, Available commission, Pending commission, Conversion rate | Sales period | Lookup |
| [UX-05-002](../src/features/records/policies/agent.ts#L47) | Agent profile | Agent code, Registered code | Profile check | Record |
| [UX-05-003](../src/features/records/policies/agent.ts#L49) | Digital agent ID | Credential expiry | ID expiry | Record |
| [UX-05-004](../src/features/records/policies/agent.ts#L51) | Agreement | Agreement version, Acceptance, Renewal date | Signed version | Record |
| [UX-05-005](../src/features/records/policies/agent.ts#L61) | Digital storefront | Store status | Approved shop URL | Record |
| [UX-05-006](../src/features/records/policies/agent.ts#L68) | Store customization | Featured products, Display slots | Preview revision | Record |
| [UX-05-007](../src/features/records/policies/agent.ts#L70) | Product catalog | Available inventory, Sample allocation | Collection code | Lookup |
| [UX-05-008](../src/features/records/policies/agent.ts#L72) | Commission rates | Eligible sales, Rate | Approved rate | Record |
| [UX-05-009](../src/features/records/policies/agent.ts#L74) | Commission calculator | Amount, Quantity, Agent rate, Returned value | Gross and net | Record |
| [UX-05-010](../src/features/records/policies/agent.ts#L80) | My sales | Eligible value, Refunded portion | Order numbers | Lookup |
| [UX-05-011](../src/features/records/policies/agent.ts#L82) | Assisted orders | Free stock, Units | Quote ID | Record |
| [UX-05-012](../src/features/records/policies/agent.ts#L84) | Customers | Consent | Customer alias | Record |
| [UX-05-013](../src/features/records/policies/agent.ts#L86) | Leads & pipeline | Pipeline value, Win probability | Next opportunity | Record |
| [UX-05-014](../src/features/records/policies/agent.ts#L88) | Follow-ups | Contact date, Due date | Contact outcome | Record |
| [UX-05-015](../src/features/records/policies/agent.ts#L90) | Sales calendar | Visit start, Visit end | Visit result | Record |
| [UX-05-016](../src/features/records/policies/agent.ts#L92) | Earnings | Gross commission, Clawbacks | Statement period | Record |
| [UX-05-017](../src/features/records/policies/agent.ts#L94) | Commission ledger | Commission earned, Released amount | Ledger reference | Record |
| [UX-05-018](../src/features/records/policies/agent.ts#L96) | Pending commissions | Fulfilled date, Release date | Release decision | Record |
| [UX-05-019](../src/features/records/policies/agent.ts#L98) | Withdrawal request | Withdrawable balance, Amount | Request ID | Lookup |
| [UX-05-020](../src/features/records/policies/agent.ts#L100) | Bank accounts | Account holder, Verified payee | Masked reference | Record |
| [UX-05-021](../src/features/records/policies/agent.ts#L102) | Payout history | Approved payout, Received payout | Settlement ID | Record |
| [UX-05-022](../src/features/records/policies/agent.ts#L104) | Statements | Opening balance, New earnings, Withdrawn | Statement ID | Record |
| [UX-05-023](../src/features/records/policies/agent.ts#L108) | Sales targets | Monthly target, Achieved | Target variance | Record |
| [UX-05-024](../src/features/records/policies/agent.ts#L110) | Rank & leaderboard | Rank, Agent count | Ranking period | Record |
| [UX-05-025](../src/features/records/policies/agent.ts#L114) | Bonuses | Qualifying volume, Bonus threshold, Award per threshold | Bonus calculation | Record |
| [UX-05-026](../src/features/records/policies/agent.ts#L119) | Marketing center | Rights expiry | Campaign ID | Record |
| [UX-05-027](../src/features/records/policies/agent.ts#L121) | QR codes & tracking links | Tracked clicks, Attributed orders | Tracking code | Record |
| [UX-05-028](../src/features/records/policies/agent.ts#L123) | Poster generator | Artwork approval | Artwork revision | Record |
| [UX-05-029](../src/features/records/policies/agent.ts#L125) | Campaigns | Start, End | Offer code | Record |
| [UX-05-030](../src/features/records/policies/agent.ts#L127) | Sample requests | Sample allowance, Quantity | Dispatch reference | Record |
| [UX-05-031](../src/features/records/policies/agent.ts#L129) | Corporate sales & quotations | Quote amount, Quantity | Quote reference | Action |
| [UX-05-032](../src/features/records/policies/agent.ts#L131) | Territory | Territory code, Excluded code | District decision | Record |
| [UX-05-033](../src/features/records/policies/agent.ts#L133) | Outlet opportunities | Projected monthly sales, Break-even sales | Site review | Record |
| [UX-05-034](../src/features/records/policies/agent.ts#L135) | Academy | Assigned lessons, Finished lessons | Course result | Record |
| [UX-05-035](../src/features/records/policies/agent.ts#L137) | Certificates | Exam score, Passing score | Certificate ID | Record |
| [UX-05-036](../src/features/records/policies/agent.ts#L139) | Agent support | Response minutes, Response SLA | Support outcome | Record |
| [UX-05-037](../src/features/records/policies/agent.ts#L141) | Sales analytics | Sales, Orders | Conversion insight | Record |
| [UX-05-038](../src/features/records/policies/agent.ts#L143) | Expense tracker | Expense allowance, Amount | Receipt reference | Record |
| [UX-05-039](../src/features/records/policies/agent.ts#L145) | AI sales assistant | Open leads, Expected conversion, Average sale | Follow-up plan | Record |

## Franchise member (47)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-06-001](../src/features/records/policies/franchise.ts#L33) | Franchise overview | Outlet revenue, Gross profit, Inventory value, Outstanding balance | Reporting period | Record |
| [UX-06-002](../src/features/records/policies/franchise.ts#L43) | Business profile | Registration number, Registry reference | Business reference | Record |
| [UX-06-003](../src/features/records/policies/franchise.ts#L45) | Business verification | Document check | Review result | Record |
| [UX-06-004](../src/features/records/policies/franchise.ts#L47) | Agreement & renewal | Effective date, Expiry date | Next renewal | Record |
| [UX-06-005](../src/features/records/policies/franchise.ts#L49) | My outlets | Sales, Trading days | Outlet IDs | Record |
| [UX-06-006](../src/features/records/policies/franchise.ts#L51) | New outlet application | Investment, Setup requirement | Application ID | Record |
| [UX-06-007](../src/features/records/policies/franchise.ts#L53) | Territory & location | Travel distance, Permitted radius | Location decision | Record |
| [UX-06-008](../src/features/records/policies/franchise.ts#L55) | Opening hours | Opening time, Closing time | Approved schedule | Record |
| [UX-06-009](../src/features/records/policies/franchise.ts#L57) | Staff & roles | Outlet, Assigned outlet | Roster reference | Action |
| [UX-06-010](../src/features/records/policies/franchise.ts#L59) | Attendance | Clock in, Clock out | Attendance exceptions | Record |
| [UX-06-011](../src/features/records/policies/franchise.ts#L61) | Product catalog | Outlet stock, Order quantity | Range revision | Lookup |
| [UX-06-012](../src/features/records/policies/franchise.ts#L63) | Wholesale price list | Retail price, Purchase price | Price schedule | Record |
| [UX-06-013](../src/features/records/policies/franchise.ts#L65) | Retail pricing | Proposed price, Price floor | Price revision | Record |
| [UX-06-014](../src/features/records/policies/franchise.ts#L67) | Margin calculator | Selling price, Landed cost | Margin result | Record |
| [UX-06-015](../src/features/records/policies/franchise.ts#L69) | Stock order | Units, Wholesale price | Transfer reference | Record |
| [UX-06-016](../src/features/records/policies/franchise.ts#L71) | Purchase orders | Open credit, Total | PO reference | Record |
| [UX-06-017](../src/features/records/policies/franchise.ts#L73) | Goods received | Ordered quantity, Received quantity | Receipt ID | Record |
| [UX-06-018](../src/features/records/policies/franchise.ts#L75) | Outlet inventory | Physical count, Reserved units | Stock count | Record |
| [UX-06-019](../src/features/records/policies/franchise.ts#L77) | Batch & expiry | Expiry date | Lot disposition | Record |
| [UX-06-020](../src/features/records/policies/franchise.ts#L79) | Stock adjustments | Batch units, Quantity | Adjustment ID | Record |
| [UX-06-021](../src/features/records/policies/franchise.ts#L81) | Stock transfers | Source, Destination, Quantity, Free units | Transfer ID | Record |
| [UX-06-022](../src/features/records/policies/franchise.ts#L83) | Damage & returns | Delivered units, Quantity | Return disposition | Record |
| [UX-06-023](../src/features/records/policies/franchise.ts#L85) | POS launch | Terminal check | Terminal ID | Record |
| [UX-06-024](../src/features/records/policies/franchise.ts#L87) | Cashiers & shifts | Expected cash, Opening cash | Shift ID | Lookup |
| [UX-06-025](../src/features/records/policies/franchise.ts#L89) | Daily closing | Actual cash, Expected cash | Cash variance | Lookup |
| [UX-06-026](../src/features/records/policies/franchise.ts#L91) | Retail orders | Total, Collected amount | Order ID | Record |
| [UX-06-027](../src/features/records/policies/franchise.ts#L93) | Click & collect | Handover check | Handover reference | Record |
| [UX-06-028](../src/features/records/policies/franchise.ts#L95) | Local fulfillment | Stops allocated, Local courier capacity | Route reference | Record |
| [UX-06-029](../src/features/records/policies/franchise.ts#L97) | Outlet customers | Visits, Tier requirement | Member reference | Record |
| [UX-06-030](../src/features/records/policies/franchise.ts#L99) | Loyalty & promotions | Basket before offers, Promotion percent | Promotion reference | Record |
| [UX-06-031](../src/features/records/policies/franchise.ts#L101) | Sales reports | Revenue, Returns, Transactions | Net sales | Record |
| [UX-06-032](../src/features/records/policies/franchise.ts#L105) | Expenses | Amount, Unrecoverable tax | Expense voucher | Record |
| [UX-06-033](../src/features/records/policies/franchise.ts#L107) | Profit & loss | Net sales, Operating costs | Net result | Record |
| [UX-06-034](../src/features/records/policies/franchise.ts#L109) | Invoices & payments | Invoice total, Payment received | Settlement reference | Record |
| [UX-06-035](../src/features/records/policies/franchise.ts#L111) | Fees & royalties | Royalty base, Royalty rate | Fee calculation | Record |
| [UX-06-036](../src/features/records/policies/franchise.ts#L113) | Settlements | Collections, Deductions | Settlement period | Record |
| [UX-06-037](../src/features/records/policies/franchise.ts#L115) | Credit limits & outstanding | Credit line, Drawn credit | Credit decision | Record |
| [UX-06-038](../src/features/records/policies/franchise.ts#L117) | Marketing materials | Posters supplied, Posters displayed | Asset ID | Record |
| [UX-06-039](../src/features/records/policies/franchise.ts#L119) | Brand guidelines | Required brand elements, Compliant elements | Brand review | Record |
| [UX-06-040](../src/features/records/policies/franchise.ts#L121) | Inspections & compliance | Score, Pass threshold | Correction report | Record |
| [UX-06-041](../src/features/records/policies/franchise.ts#L123) | Sales targets & incentives | Target, Actual, Incentive | Incentive result | Record |
| [UX-06-042](../src/features/records/policies/franchise.ts#L128) | Training & certificates | Certificate expiry | Training evidence | Record |
| [UX-06-043](../src/features/records/policies/franchise.ts#L130) | Support | Resolution | Ticket result | Record |
| [UX-06-044](../src/features/records/policies/franchise.ts#L132) | Document center | Expiry | Document version | Record |
| [UX-06-045](../src/features/records/policies/franchise.ts#L134) | Multi-outlet analytics | Profit, Outlets | Outlet comparison | Record |
| [UX-06-046](../src/features/records/policies/franchise.ts#L136) | Business planner | Fixed expenses, Unit selling price, Variable unit cost | Scenario name | Record |
| [UX-06-047](../src/features/records/policies/franchise.ts#L144) | AI business assistant | Current turnover, Growth percent | Business decision | Record |

## Outlet POS (33)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-07-001](../src/features/records/policies/pos.ts#L27) | POS login | Cashier session | Operator alias | Record |
| [UX-07-002](../src/features/records/policies/pos.ts#L29) | Outlet & terminal selection | Terminal, Paired terminal | Outlet and device | Record |
| [UX-07-003](../src/features/records/policies/pos.ts#L31) | Open shift | Opening cash, Float counted | Opening amount | Action |
| [UX-07-004](../src/features/records/policies/pos.ts#L33) | Billing terminal | Basket units, Unit price | Bill reference | Record |
| [UX-07-005](../src/features/records/policies/pos.ts#L35) | Barcode & product lookup | Scanned code, SKU barcode | Scanned SKU | Record |
| [UX-07-006](../src/features/records/policies/pos.ts#L37) | Customer identification | Membership ID, Scanned member | Member alias | Record |
| [UX-07-007](../src/features/records/policies/pos.ts#L39) | Customer registration | Customer consent | Registration ID | Record |
| [UX-07-008](../src/features/records/policies/pos.ts#L41) | Loyalty redemption | Available points, Redeemed points | Points used | Lookup |
| [UX-07-009](../src/features/records/policies/pos.ts#L43) | Agent attribution | Agent code, Buying member code | Agent reference | Record |
| [UX-07-010](../src/features/records/policies/pos.ts#L45) | Discount approval | Permitted discount, Discount amount | Manager reference | Record |
| [UX-07-011](../src/features/records/policies/pos.ts#L47) | Payment selection | Connection, Payment method | Tender type | Record |
| [UX-07-012](../src/features/records/policies/pos.ts#L53) | Cash payment | Cash tendered, Amount | Cash receipt | Record |
| [UX-07-013](../src/features/records/policies/pos.ts#L55) | Card & QR payment | Terminal response amount, Amount | Payment reference | Record |
| [UX-07-014](../src/features/records/policies/pos.ts#L57) | Split payment | Bill total, Cash portion, Card portion, QR portion | Split receipt | Record |
| [UX-07-015](../src/features/records/policies/pos.ts#L69) | Hold & resume bills | Hold minutes, Hold limit | Bill ID | Record |
| [UX-07-016](../src/features/records/policies/pos.ts#L71) | Receipt preview | Net purchases, Receipt tax | Receipt ID | Record |
| [UX-07-017](../src/features/records/policies/pos.ts#L73) | Payment success | Authorization reference, Capture reference | Sale reference | Record |
| [UX-07-018](../src/features/records/policies/pos.ts#L75) | Payment failure | Retry count, Retry limit | Retry result | Record |
| [UX-07-019](../src/features/records/policies/pos.ts#L77) | Returns & exchanges | Returnable quantity, Quantity | Reversal ID | Record |
| [UX-07-020](../src/features/records/policies/pos.ts#L79) | Manager approval | Requesting cashier, Approving manager | Review decision | Record |
| [UX-07-021](../src/features/records/policies/pos.ts#L81) | Cash in & out | Type, Amount, Drawer before | Drawer reason | Lookup + Action |
| [UX-07-022](../src/features/records/policies/pos.ts#L89) | Close shift | Counted cash, Expected cash | Closing variance | Lookup + Action |
| [UX-07-023](../src/features/records/policies/pos.ts#L91) | Shift report | Gross takings, Returns | Report period | Record |
| [UX-07-024](../src/features/records/policies/pos.ts#L93) | Stock availability | Shelf quantity, Requested units | Available packs | Lookup |
| [UX-07-025](../src/features/records/policies/pos.ts#L95) | Offline mode & sync | Unresolved conflicts | Reconciliation result | Record |
| [UX-07-026](../src/features/records/policies/pos.ts#L97) | Customer display | Basket subtotal, Display discount | Display terminal | Record |
| [UX-07-027](../src/features/records/policies/pos.ts#L99) | Sales history | Total, Refunded to date | Receipt reference | Record |
| [UX-07-028](../src/features/records/policies/pos.ts#L101) | Click & collect | Pickup, Collection reference | Pickup confirmation | Record |
| [UX-07-029](../src/features/records/policies/pos.ts#L103) | Hardware settings | Peripheral self-test | Device result | Record |
| [UX-07-030](../src/features/records/policies/pos.ts#L105) | Mobile POS | Offline basket, Mobile transaction limit | Mobile terminal | Record |
| [UX-07-031](../src/features/records/policies/pos.ts#L107) | Self checkout | Scanned items, Bagging count | Handover ID | Record |
| [UX-07-032](../src/features/records/policies/pos.ts#L109) | POS analytics | Daily sales, Transactions | Retail projection | Record |
| [UX-07-033](../src/features/records/policies/pos.ts#L111) | Training mode | Training isolation | Training result | Record |

## Bulk & packaging (34)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-08-001](../src/features/records/policies/packaging.ts#L33) | Packaging overview | Bulk input grams, Packed grams | Production period | Record |
| [UX-08-002](../src/features/records/policies/packaging.ts#L35) | Bulk product master | Nominal weight kg | Material ID | Record |
| [UX-08-003](../src/features/records/policies/packaging.ts#L39) | Supplier batches | Expiry date | Supplier lot | Record |
| [UX-08-004](../src/features/records/policies/packaging.ts#L41) | Internal batch creation | Received kg, Rejected kg | Internal lot | Record |
| [UX-08-005](../src/features/records/policies/packaging.ts#L45) | Batch genealogy | Parent batch, Child batch | Trace result | Record |
| [UX-08-006](../src/features/records/policies/packaging.ts#L47) | Bulk stock | Bulk grams, Reserved grams | Weight on hand | Record |
| [UX-08-007](../src/features/records/policies/packaging.ts#L49) | Units of measure | Conversion, Quantity to convert, Precision | Grams per unit | Record |
| [UX-08-008](../src/features/records/policies/packaging.ts#L57) | Packaging materials | Material on hand, Units | Material receipt | Lookup |
| [UX-08-009](../src/features/records/policies/packaging.ts#L59) | Packaging specifications & BOM | Units, Grams per pack | BOM revision | Record |
| [UX-08-010](../src/features/records/policies/packaging.ts#L61) | Packaging order creation | Planned units, Fill grams | Run number | Lookup |
| [UX-08-011](../src/features/records/policies/packaging.ts#L63) | Packaging orders | Planned units, Completed units | Production status | Record |
| [UX-08-012](../src/features/records/policies/packaging.ts#L65) | Planning & scheduling | Machine start, Machine stop | Planned start | Record |
| [UX-08-013](../src/features/records/policies/packaging.ts#L67) | Bulk & material reservation | Planned packs, Grams per pack, Unreserved grams, Free pouches | Reserved weight | Lookup + Action |
| [UX-08-014](../src/features/records/policies/packaging.ts#L79) | Staff assignments | Planned output, Operators | Shift roster | Record |
| [UX-08-015](../src/features/records/policies/packaging.ts#L81) | Packaging workbench | Planned packs, Units | Workbench reference | Record |
| [UX-08-016](../src/features/records/policies/packaging.ts#L83) | Actual output & consumption | Input grams, Good grams, Reject grams, Waste grams, Returned grams | Actual output | Record |
| [UX-08-017](../src/features/records/policies/packaging.ts#L97) | Finished stock conversion | Packed units, Rejected units, Converted cost | Movement ID | Record |
| [UX-08-018](../src/features/records/policies/packaging.ts#L105) | Packaging costing | Consumed bulk cost, Material cost, Labour cost, Good packs | Cost per pack | Record |
| [UX-08-019](../src/features/records/policies/packaging.ts#L110) | Labour allocation | Crew size, Labour hours, Hourly wage | Labour cost | Record |
| [UX-08-020](../src/features/records/policies/packaging.ts#L114) | Wastage & yield | Input kg, Lost kg | Yield percentage | Record |
| [UX-08-021](../src/features/records/policies/packaging.ts#L118) | Variance management | Expected kg, Actual kg, Tolerance | Variance reason | Record |
| [UX-08-022](../src/features/records/policies/packaging.ts#L128) | Quality inspection | Defects found, Permitted defects | Inspection findings | Record |
| [UX-08-023](../src/features/records/policies/packaging.ts#L130) | Batch release | Quality disposition, Source expiry, Finished expiry | Release ID | Record |
| [UX-08-024](../src/features/records/policies/packaging.ts#L144) | Quarantine | Affected quantity, Isolated quantity | Quarantine location | Record |
| [UX-08-025](../src/features/records/policies/packaging.ts#L146) | Shelf life | Packed date, Use by | Best before | Record |
| [UX-08-026](../src/features/records/policies/packaging.ts#L148) | Product recall | Traceable units, Accounted units | Recall decision | Record |
| [UX-08-027](../src/features/records/policies/packaging.ts#L150) | Barcode & QR labels | Batch, QR batch payload | Scanned lot | Record |
| [UX-08-028](../src/features/records/policies/packaging.ts#L152) | Label designer | Ingredients and batch details checked | Layout revision | Record |
| [UX-08-029](../src/features/records/policies/packaging.ts#L154) | Label print history | Quantity, Approved print count | Print reason | Record |
| [UX-08-030](../src/features/records/policies/packaging.ts#L156) | Capacity calculator | Available grams, Unit fill grams | Pack capacity | Lookup |
| [UX-08-031](../src/features/records/policies/packaging.ts#L158) | Material requirements | Target units, Pouches per unit | Shortage quantity | Record |
| [UX-08-032](../src/features/records/policies/packaging.ts#L160) | Demand forecast | Forecast units, Available stock, Incoming units | Planned packs | Record |
| [UX-08-033](../src/features/records/policies/packaging.ts#L165) | Packaging analytics | Output, Cost per unit, Reject rate | Output trend | Record |
| [UX-08-034](../src/features/records/policies/packaging.ts#L169) | Packaging audit | Unchecked batch events | Audit finding | Record |

## Warehouse & procurement (22)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-09-001](../src/features/records/policies/warehouse.ts#L29) | Warehouse overview | Stock value, Available units | Stock position | Record |
| [UX-09-002](../src/features/records/policies/warehouse.ts#L31) | Suppliers | Quality score, Required score | Supplier ID | Action |
| [UX-09-003](../src/features/records/policies/warehouse.ts#L33) | Supplier agreements | Start date, Expiry date | Agreement version | Record |
| [UX-09-004](../src/features/records/policies/warehouse.ts#L35) | Purchase requisition | Request date, Required date | Requisition ID | Record |
| [UX-09-005](../src/features/records/policies/warehouse.ts#L37) | Quotation comparison | Unit price, Quantity, Freight, Competing total | Chosen quotation | Record |
| [UX-09-006](../src/features/records/policies/warehouse.ts#L42) | Purchase order | Quantity, Unit cost | PO number | Action |
| [UX-09-007](../src/features/records/policies/warehouse.ts#L44) | GRN receiving | Ordered kg, Received kg, Expiry | GRN number | Lookup + Action |
| [UX-09-008](../src/features/records/policies/warehouse.ts#L56) | Quality receiving | Sampled units, Accepted units | Inspection result | Lookup + Action |
| [UX-09-009](../src/features/records/policies/warehouse.ts#L58) | Bulk zones & bins | Bin capacity kg, Weight allocated kg | Zone and bin | Record |
| [UX-09-010](../src/features/records/policies/warehouse.ts#L60) | Finished goods | Released units, Reserved units | SKU count | Record |
| [UX-09-011](../src/features/records/policies/warehouse.ts#L62) | Stock reservation | Unreserved stock, Requested units | Reservation ID | Lookup |
| [UX-09-012](../src/features/records/policies/warehouse.ts#L64) | Stock transfer | Source, Destination, Quantity, Free units | Transfer ID | Lookup |
| [UX-09-013](../src/features/records/policies/warehouse.ts#L66) | Pick pack dispatch | Units picked, Manifest quantity | Dispatch number | Record |
| [UX-09-014](../src/features/records/policies/warehouse.ts#L68) | Cycle count | Counted qty, System qty | Count variance | Lookup |
| [UX-09-015](../src/features/records/policies/warehouse.ts#L70) | Stock adjustment | Current quantity, Quantity | Movement reason | Record |
| [UX-09-016](../src/features/records/policies/warehouse.ts#L72) | Inventory valuation | Units valued, Weighted unit cost | Valuation date | Record |
| [UX-09-017](../src/features/records/policies/warehouse.ts#L74) | Expiry & FEFO | Earliest eligible expiry, Picked expiry | Chosen lot | Record |
| [UX-09-018](../src/features/records/policies/warehouse.ts#L82) | Supplier returns | Receipt quantity, Quantity | Return reference | Record |
| [UX-09-019](../src/features/records/policies/warehouse.ts#L84) | Supplier scorecards | On-time delivery, Quality pass | Quality score | Record |
| [UX-09-020](../src/features/records/policies/warehouse.ts#L88) | Reorder suggestions | Daily demand, Lead days, Safety stock, Free stock, Inbound units | Replenishment plan | Lookup |
| [UX-09-021](../src/features/records/policies/warehouse.ts#L99) | Warehouse sensors | Temperature, Minimum °C, Maximum °C | Reading and unit | Record |
| [UX-09-022](../src/features/records/policies/warehouse.ts#L101) | Equipment & calibration | Next service | Service due date | Record |

## Wholesale & distribution (13)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-10-001](../src/features/records/policies/distribution.ts#L19) | Business overview | Wholesale sales, Orders | Trade period | Record |
| [UX-10-002](../src/features/records/policies/distribution.ts#L21) | Business onboarding | Registration, Verification reference | Business ID | Record |
| [UX-10-003](../src/features/records/policies/distribution.ts#L23) | Wholesale catalog | List price, Volume discount | Catalog revision | Record |
| [UX-10-004](../src/features/records/policies/distribution.ts#L25) | Bulk ordering | Ordered units, Minimum order | Bulk quote | Record |
| [UX-10-005](../src/features/records/policies/distribution.ts#L27) | Quotation requests | Quantity, Quoted rate | Quotation ID | Action |
| [UX-10-006](../src/features/records/policies/distribution.ts#L29) | Credit accounts | Credit facility, Outstanding invoices | Available limit | Record |
| [UX-10-007](../src/features/records/policies/distribution.ts#L31) | Distributor territories | Assigned region, Conflicting region | Territory reference | Record |
| [UX-10-008](../src/features/records/policies/distribution.ts#L33) | Distributor orders | Truck load capacity, Order weight | Accepted quote | Record |
| [UX-10-009](../src/features/records/policies/distribution.ts#L35) | Reseller management | Sales, Reseller rate | Reseller ID | Record |
| [UX-10-010](../src/features/records/policies/distribution.ts#L37) | Corporate gifts | Recipients, Cost per hamper | Gift quote | Record |
| [UX-10-011](../src/features/records/policies/distribution.ts#L39) | Route planning | Route distance km, Average speed km/h, Stops, Minutes per stop | Route sheet | Record |
| [UX-10-012](../src/features/records/policies/distribution.ts#L49) | Distribution settlements | Gross remittance, Trade deductions | Settlement ID | Record |
| [UX-10-013](../src/features/records/policies/distribution.ts#L51) | Performance analytics | Sales, Margin | Forecast result | Record |

## Delivery & fulfillment (10)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-11-001](../src/features/records/policies/delivery.ts#L19) | Dispatch overview | Pending dispatch, In transit, Delivered, Failed delivery | Dispatch window | Record |
| [UX-11-002](../src/features/records/policies/delivery.ts#L24) | Order routing | Cost, Next routing option | Route ID | Record |
| [UX-11-003](../src/features/records/policies/delivery.ts#L26) | Delivery zones | Distance km, Zone start, Zone end | Zone and fee | Record |
| [UX-11-004](../src/features/records/policies/delivery.ts#L28) | Courier management | Parcel count, Rate | Carrier reference | Record |
| [UX-11-005](../src/features/records/policies/delivery.ts#L30) | Driver assignments | Driver capacity, Assigned parcels | Driver alias | Record |
| [UX-11-006](../src/features/records/policies/delivery.ts#L32) | Live tracking | Minutes since update, Tracking timeout | Last stop | Record |
| [UX-11-007](../src/features/records/policies/delivery.ts#L34) | Proof of delivery | Order, Proof order reference, Recipient check | Proof reference | Lookup |
| [UX-11-008](../src/features/records/policies/delivery.ts#L44) | Failed delivery | Failure date, Reschedule date | Retry plan | Record |
| [UX-11-009](../src/features/records/policies/delivery.ts#L46) | COD reconciliation | Expected COD, Cash remitted | COD difference | Record |
| [UX-11-010](../src/features/records/policies/delivery.ts#L48) | Return to origin | Dispatched units, Returned units | Return receipt | Record |

## Head office ERP (59)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-12-001](../src/features/records/policies/office.ts#L37) | Executive overview | Revenue, Cost of sales | Executive decision | Record |
| [UX-12-002](../src/features/records/policies/office.ts#L39) | Universal approval center | Submitted by, Reviewed by | Decision reference | Record |
| [UX-12-003](../src/features/records/policies/office.ts#L41) | Business targets | Target, Actual | Target gap | Record |
| [UX-12-004](../src/features/records/policies/office.ts#L43) | Customer 360 | Lifetime spend, Completed orders | Member reference | Record |
| [UX-12-005](../src/features/records/policies/office.ts#L45) | Users & roles | User, Granting operator | Role decision | Record |
| [UX-12-006](../src/features/records/policies/office.ts#L47) | Identity reviews | Submitted identity reference, Reviewed reference | Verification result | Record |
| [UX-12-007](../src/features/records/policies/office.ts#L49) | Products & variants | Parent SKU, Variant SKU | Variant SKU | Record |
| [UX-12-008](../src/features/records/policies/office.ts#L51) | Pricing & price lists | Current price, Proposed discount | Pricing version | Lookup |
| [UX-12-009](../src/features/records/policies/office.ts#L53) | Product profitability | Net sales, Cost of goods sold | Margin calculation | Record |
| [UX-12-010](../src/features/records/policies/office.ts#L55) | Orders command center | Requested lines, Allocated lines | Order decision | Record |
| [UX-12-011](../src/features/records/policies/office.ts#L57) | Manual payment review | Payment due, Bank receipt total | Payment decision | Lookup |
| [UX-12-012](../src/features/records/policies/office.ts#L59) | Online payment transactions | Gateway capture ID, Merchant payment ID | Transaction alias | Record |
| [UX-12-013](../src/features/records/policies/office.ts#L61) | Returns & refund approvals | Captured amount, Already refunded, Requested refund | Refund decision | Lookup |
| [UX-12-014](../src/features/records/policies/office.ts#L73) | Subscriptions | Last dispatch, Next delivery | Subscription ID | Record |
| [UX-12-015](../src/features/records/policies/office.ts#L75) | Loyalty rule builder | Qualifying spend, Spend per point | Loyalty rule | Record |
| [UX-12-016](../src/features/records/policies/office.ts#L77) | Membership tiers | Member score, Tier minimum | Tier threshold | Record |
| [UX-12-017](../src/features/records/policies/office.ts#L79) | Referral rule builder | Referrer ID, Referred account | Referral outcome | Record |
| [UX-12-018](../src/features/records/policies/office.ts#L81) | Wallet & gift cards | Card balance, Redemption | Credit reference | Record |
| [UX-12-019](../src/features/records/policies/office.ts#L83) | Agent applications | Applicant verification | Application result | Record |
| [UX-12-020](../src/features/records/policies/office.ts#L85) | Agent network | Sales, Network rate | Agent status | Record |
| [UX-12-021](../src/features/records/policies/office.ts#L87) | Agent agreement | Expiry | Signed version | Record |
| [UX-12-022](../src/features/records/policies/office.ts#L89) | Agent storefront moderation | Moderation result | Moderation result | Record |
| [UX-12-023](../src/features/records/policies/office.ts#L91) | Sales attribution | Agent, Tracked agent | Attribution outcome | Record |
| [UX-12-024](../src/features/records/policies/office.ts#L93) | Commission rule builder | Eligible value, Rate percent | Effective rate | Record |
| [UX-12-025](../src/features/records/policies/office.ts#L95) | Commission simulator | Gross sales, Excluded sales, Rate percent | Estimated payout | Record |
| [UX-12-026](../src/features/records/policies/office.ts#L101) | Withdrawals & payouts | Cleared commission, Amount requested | Settlement reference | Lookup |
| [UX-12-027](../src/features/records/policies/office.ts#L103) | Agent performance | Sales, Active agents | Agent result | Record |
| [UX-12-028](../src/features/records/policies/office.ts#L105) | Affiliate management | Sales, Commission | Affiliate reference | Record |
| [UX-12-029](../src/features/records/policies/office.ts#L107) | Franchise applications | Available investment, Required capital | Business decision | Record |
| [UX-12-030](../src/features/records/policies/office.ts#L109) | Franchise network | Permitted outlets, Outlets | Network report | Record |
| [UX-12-031](../src/features/records/policies/office.ts#L111) | Outlet control | Revenue, Stock | Outlet decision | Record |
| [UX-12-032](../src/features/records/policies/office.ts#L113) | Franchise settlement | Collected sales, Fees due, Reversals | Settlement sheet | Record |
| [UX-12-033](../src/features/records/policies/office.ts#L117) | Fees & royalties | Eligible turnover, Fee percent | Royalty due | Record |
| [UX-12-034](../src/features/records/policies/office.ts#L119) | Compliance inspection | Inspection score, Minimum score | Inspection outcome | Record |
| [UX-12-035](../src/features/records/policies/office.ts#L121) | POS command center | Terminals, Active shifts | Till report | Record |
| [UX-12-036](../src/features/records/policies/office.ts#L123) | POS terminal devices | Hours since sync, Offline allowance | Device ID | Record |
| [UX-12-037](../src/features/records/policies/office.ts#L125) | POS cash variance | Expected float, Counted float | Variance decision | Lookup |
| [UX-12-038](../src/features/records/policies/office.ts#L127) | POS refund review | Original POS sale, Requested return | Refund receipt | Record |
| [UX-12-039](../src/features/records/policies/office.ts#L129) | Inventory control | Available units, Requested units | Control result | Lookup |
| [UX-12-040](../src/features/records/policies/office.ts#L131) | Supplier procurement | Procurement budget, Amount | Purchase reference | Record |
| [UX-12-041](../src/features/records/policies/office.ts#L133) | Delivery control | Dispatch date, ETA | Dispatch action | Record |
| [UX-12-042](../src/features/records/policies/office.ts#L135) | Business expansion map | Projected revenue, Proposed locations | Location assessment | Record |
| [UX-12-043](../src/features/records/policies/office.ts#L137) | Marketing campaigns | Budget, Revenue | Campaign ID | Record |
| [UX-12-044](../src/features/records/policies/office.ts#L141) | Visual CMS builder | Unresolved page links | Site revision | Record |
| [UX-12-045](../src/features/records/policies/office.ts#L143) | Marketing asset library | License end | Usage agreement | Record |
| [UX-12-046](../src/features/records/policies/office.ts#L145) | Academy administration | Invited learners, Active learners | Course outcome | Record |
| [UX-12-047](../src/features/records/policies/office.ts#L147) | HR & payroll | Amount, Payroll deductions | Payroll period | Record |
| [UX-12-048](../src/features/records/policies/office.ts#L149) | Document vault | Expiry | Version reference | Record |
| [UX-12-049](../src/features/records/policies/office.ts#L151) | Workflow automation | Trigger event, Emitted event | Matched records | Record |
| [UX-12-050](../src/features/records/policies/office.ts#L153) | Fraud & risk cases | Observed risk score, Allowed score | Case finding | Record |
| [UX-12-051](../src/features/records/policies/office.ts#L155) | Audit log | Resource, Source resource | Audit reference | Record |
| [UX-12-052](../src/features/records/policies/office.ts#L157) | Integration health | Availability, SLA percent | Service result | Record |
| [UX-12-053](../src/features/records/policies/office.ts#L159) | System settings | Default locale, Timezone, Currency | Settings version | Record |
| [UX-12-054](../src/features/records/policies/office.ts#L175) | Security & backup | Restore test | Recovery reference | Record |
| [UX-12-055](../src/features/records/policies/office.ts#L177) | Custom reports | Revenue, Margin | Report title | Record |
| [UX-12-056](../src/features/records/policies/office.ts#L179) | Data quality center | Remaining duplicates | Correction reference | Record |
| [UX-12-057](../src/features/records/policies/office.ts#L181) | AI executive assistant | Current sales, Prior sales | Decision summary | Record |
| [UX-12-058](../src/features/records/policies/office.ts#L189) | Business simulator | Forecast orders, Average order, Scenario expenses | Scenario delta | Record |
| [UX-12-059](../src/features/records/policies/office.ts#L194) | Digital twin | Daily capacity, Daily demand, Days simulated, Starting inventory | Simulation outcome | Record |

## Finance & settlement (23)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-13-001](../src/features/records/policies/finance.ts#L33) | Finance overview | Cash balance, Receivables, Payables | Reporting date | Record |
| [UX-13-002](../src/features/records/policies/finance.ts#L37) | Chart of accounts | Code, Type | Account code | Record |
| [UX-13-003](../src/features/records/policies/finance.ts#L47) | General ledger | Debits, Credits | Posting ID | Record |
| [UX-13-004](../src/features/records/policies/finance.ts#L49) | Journal entries | Debit account, Credit account, Debit amount, Credit amount, Amount | Journal ID | Action |
| [UX-13-005](../src/features/records/policies/finance.ts#L67) | Accounts receivable | Invoice total, Receipts applied, Amount | Receivable balance | Lookup + Action |
| [UX-13-006](../src/features/records/policies/finance.ts#L69) | Accounts payable | Supplier bill, Payments applied, Amount | Payable balance | Lookup + Action |
| [UX-13-007](../src/features/records/policies/finance.ts#L71) | Bank reconciliation | Statement amount, Book amount | Unmatched amount | Record |
| [UX-13-008](../src/features/records/policies/finance.ts#L73) | Payment allocation | Unallocated payment, Allocation, Amount | Allocation ID | Lookup + Action |
| [UX-13-009](../src/features/records/policies/finance.ts#L75) | Expenses & petty cash | Petty cash float, Amount | Voucher reference | Record |
| [UX-13-010](../src/features/records/policies/finance.ts#L77) | Fixed assets & depreciation | Cost, Residual value, Useful life months, Amount | Depreciation posted | Action |
| [UX-13-011](../src/features/records/policies/finance.ts#L89) | Tax management | Taxable base, Tax rate | Tax amount | Record |
| [UX-13-012](../src/features/records/policies/finance.ts#L91) | Budget vs actual | Budget, Actual | Budget variance | Action |
| [UX-13-013](../src/features/records/policies/finance.ts#L95) | Trial balance | Debit total, Credit total | Trial difference | Lookup |
| [UX-13-014](../src/features/records/policies/finance.ts#L97) | Profit & loss | Income, Expenses | Period profit | Lookup |
| [UX-13-015](../src/features/records/policies/finance.ts#L99) | Balance sheet | Assets, Liabilities, Equity | Balance difference | Lookup |
| [UX-13-016](../src/features/records/policies/finance.ts#L109) | Cash flow | Inflows, Outflows | Cash change | Record |
| [UX-13-017](../src/features/records/policies/finance.ts#L111) | Period closing | Unposted journals | Closing date | Lookup |
| [UX-13-018](../src/features/records/policies/finance.ts#L113) | Agent commission payout | Earned commission, Payout requested | Payout receipt | Record |
| [UX-13-019](../src/features/records/policies/finance.ts#L115) | Franchise settlement | Franchise sales, Retained fee | Net payable | Record |
| [UX-13-020](../src/features/records/policies/finance.ts#L117) | Loyalty & referral liability | Outstanding points, Value per point, Unpaid referral credits | Outstanding points | Record |
| [UX-13-021](../src/features/records/policies/finance.ts#L122) | Gift card & credit liability | Issued value, Redeemed value | Credit liability | Record |
| [UX-13-022](../src/features/records/policies/finance.ts#L124) | Settlement disputes | Amount, Settlement proposal | Dispute outcome | Record |
| [UX-13-023](../src/features/records/policies/finance.ts#L126) | Cost center analytics | Revenue, Costs | Centre variance | Record |

## Marketing & academy (16)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-14-001](../src/features/records/policies/marketing.ts#L22) | Marketing overview | Campaign revenue, Spend | Performance period | Record |
| [UX-14-002](../src/features/records/policies/marketing.ts#L26) | Campaign builder | Budget, Planned impressions | Campaign reference | Record |
| [UX-14-003](../src/features/records/policies/marketing.ts#L28) | Promotions & coupons | Qualifying subtotal, Coupon percent | Discount code | Record |
| [UX-14-004](../src/features/records/policies/marketing.ts#L30) | Campaign calendar | Start date, End date | Approved dates | Record |
| [UX-14-005](../src/features/records/policies/marketing.ts#L32) | Customer segmentation | Revenue, Members | Recipient count | Record |
| [UX-14-006](../src/features/records/policies/marketing.ts#L34) | Email SMS push messaging | Audience size, Consenting recipients | Audience ID | Record |
| [UX-14-007](../src/features/records/policies/marketing.ts#L36) | Asset library | Usage rights end | Asset reference | Record |
| [UX-14-008](../src/features/records/policies/marketing.ts#L38) | Personalized poster generator | Agent code, Encoded agent | Poster version | Record |
| [UX-14-009](../src/features/records/policies/marketing.ts#L40) | SEO & analytics | Visits, Search clicks | Conversion change | Record |
| [UX-14-010](../src/features/records/policies/marketing.ts#L42) | CMS homepage | Missing section translations | Homepage version | Record |
| [UX-14-011](../src/features/records/policies/marketing.ts#L44) | Content preview & publish | Preview approval | Published revision | Record |
| [UX-14-012](../src/features/records/policies/marketing.ts#L46) | Course builder | Passing score, Required minimum | Course version | Action |
| [UX-14-013](../src/features/records/policies/marketing.ts#L48) | Training library | All lessons, Published lessons | Resource ID | Record |
| [UX-14-014](../src/features/records/policies/marketing.ts#L50) | Quiz builder | Answer options, Correct answer | Pass mark | Action |
| [UX-14-015](../src/features/records/policies/marketing.ts#L62) | Certificate management | Expiry | Certificate number | Record |
| [UX-14-016](../src/features/records/policies/marketing.ts#L64) | Training analytics | Enrolled, Completed | Training result | Record |

## Support & governance (14)

| ID | Workspace | Decision inputs | Completion evidence | Capability |
| --- | --- | --- | --- | --- |
| [UX-15-001](../src/features/records/policies/governance.ts#L18) | Support inbox | Minutes waiting, First response target | Ticket assignment | Record |
| [UX-15-002](../src/features/records/policies/governance.ts#L20) | Ticket details | Customer outcome | Resolution note | Lookup + Action |
| [UX-15-003](../src/features/records/policies/governance.ts#L22) | Knowledge base | Article views, Helpful votes | Article reference | Record |
| [UX-15-004](../src/features/records/policies/governance.ts#L24) | Privacy requests | Request date, Response deadline | Request disposition | Record |
| [UX-15-005](../src/features/records/policies/governance.ts#L26) | Risk case review | Risk score, Escalation threshold | Case decision | Record |
| [UX-15-006](../src/features/records/policies/governance.ts#L28) | Role & permissions | Role, Excluded role | Access decision | Record |
| [UX-15-007](../src/features/records/policies/governance.ts#L30) | Approval policies | Approver limit, Request amount | Routing outcome | Record |
| [UX-15-008](../src/features/records/policies/governance.ts#L32) | Feature flags | Target users, Rollout percent | Flag revision | Record |
| [UX-15-009](../src/features/records/policies/governance.ts#L36) | Configuration versions | Version, Prior version | Change summary | Record |
| [UX-15-010](../src/features/records/policies/governance.ts#L38) | Notification templates | Required placeholder, Provided placeholder | Template reference | Record |
| [UX-15-011](../src/features/records/policies/governance.ts#L40) | Device management | Device authorization | Device alias | Record |
| [UX-15-012](../src/features/records/policies/governance.ts#L42) | System health | Availability, Service objective | Health result | Record |
| [UX-15-013](../src/features/records/policies/governance.ts#L44) | Backup & recovery | Restore test | Restore result | Record |
| [UX-15-014](../src/features/records/policies/governance.ts#L46) | Business continuity | Recovery minutes, Recovery target | Drill result | Record |
