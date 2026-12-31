import {
  type Policy,
  add,
  average,
  count,
  decision,
  difference,
  equal,
  expires,
  field,
  formula,
  hours,
  limit,
  margin,
  match,
  max,
  multiply,
  period,
  positive,
  price,
  rate,
  result,
  score,
  share,
  signed,
  stock,
  threshold,
  transfer,
  units,
  verify,
} from './checks.ts'
export const franchise: Record<string, Policy> = {
  // Franchise overview
  'UX-06-001': formula(
    [
      positive('Outlet revenue'),
      signed('Gross profit'),
      field('Inventory value'),
      field('Outstanding balance'),
    ],
    (revenue, gross) => result('Outlet gross margin', (100 * gross) / revenue, '%'),
  ),
  // Business profile
  'UX-06-002': match('Registration number', 'Registry reference', 'Business registration checked'),
  // Business verification
  'UX-06-003': verify('Document check', 'Verified', 'Incomplete', 'Business documents accepted'),
  // Agreement & renewal
  'UX-06-004': period('Effective date', 'Expiry date', 'Franchise term'),
  // My outlets
  'UX-06-005': average('Sales', 'Trading days', 'Sales per trading day'),
  // New outlet application
  'UX-06-006': threshold('Investment', 'Setup requirement', 'Funding headroom'),
  // Territory & location
  'UX-06-007': max('Travel distance', 'Permitted radius', 'Territory range left', 'km'),
  // Opening hours
  'UX-06-008': hours('Opening time', 'Closing time', 'Daily opening time'),
  // Staff & roles
  'UX-06-009': match('Outlet', 'Assigned outlet', 'Role limited to assigned outlet'),
  // Attendance
  'UX-06-010': hours('Clock in', 'Clock out', 'Shift length'),
  // Product catalog
  'UX-06-011': stock('Outlet stock', 'Order quantity', 'Available after sale'),
  // Wholesale price list
  'UX-06-012': margin('Retail price', 'Purchase price', 'Retail margin'),
  // Retail pricing
  'UX-06-013': threshold('Proposed price', 'Price floor', 'Price floor headroom'),
  // Margin calculator
  'UX-06-014': margin('Selling price', 'Landed cost', 'Gross margin'),
  // Stock order
  'UX-06-015': multiply('Units', 'Wholesale price', 'Stock order value'),
  // Purchase orders
  'UX-06-016': limit('Open credit', 'Total', 'Credit after purchase'),
  // Goods received
  'UX-06-017': stock('Ordered quantity', 'Received quantity', 'Units still due'),
  // Outlet inventory
  'UX-06-018': formula([units('Physical count'), units('Reserved units')], (x, y) =>
    result('Free outlet stock', x - y, 'units', y <= x, 'Reserved units exceeds Physical count')),
  // Batch & expiry
  'UX-06-019': expires('Expiry date', 'Remaining shelf life'),
  // Stock adjustments
  'UX-06-020': stock('Batch units', 'Quantity', 'Stock after shrinkage'),
  // Stock transfers
  'UX-06-021': transfer('Source', 'Destination', 'Quantity'),
  // Damage & returns
  'UX-06-022': stock('Delivered units', 'Quantity', 'Good units retained'),
  // POS launch
  'UX-06-023': verify('Terminal check', 'Paired', 'Unpaired', 'POS ready for an opening float'),
  // Cashiers & shifts
  'UX-06-024': difference('Expected cash', 'Opening cash', 'Cash movement for shift'),
  // Daily closing
  'UX-06-025': equal('Actual cash', 'Expected cash', 'Cash to reconcile'),
  // Retail orders
  'UX-06-026': limit('Total', 'Collected amount', 'Retail order balance'),
  // Click & collect
  'UX-06-027': verify('Handover check', 'Recipient verified', 'Awaiting pickup', 'Collection authorised'),
  // Local fulfillment
  'UX-06-028': max('Stops allocated', 'Local courier capacity', 'Stops available'),
  // Outlet customers
  'UX-06-029': threshold('Visits', 'Tier requirement', 'Visits above tier threshold'),
  // Loyalty & promotions
  'UX-06-030': price('Basket before offers', 'Promotion percent', 'Promotional total'),
  // Sales reports
  'UX-06-031': formula([field('Revenue'), field('Returns'), count('Transactions')], (r, v, n) =>
    result('Net basket', (r - v) / n, 'LKR', v <= r, 'Returns exceed revenue'),
  ),
  // Expenses
  'UX-06-032': add('Amount', 'Unrecoverable tax', 'Total outlet expenditure'),
  // Profit & loss
  'UX-06-033': difference('Net sales', 'Operating costs', 'Operating profit'),
  // Invoices & payments
  'UX-06-034': limit('Invoice total', 'Payment received', 'Outstanding invoice'),
  // Fees & royalties
  'UX-06-035': rate('Royalty base', 'Royalty rate', 'Royalty payable'),
  // Settlements
  'UX-06-036': difference('Collections', 'Deductions', 'Net franchise settlement'),
  // Credit limits & outstanding
  'UX-06-037': limit('Credit line', 'Drawn credit', 'Credit available'),
  // Marketing materials
  'UX-06-038': stock('Posters supplied', 'Posters displayed', 'Posters in storage'),
  // Brand guidelines
  'UX-06-039': share('Required brand elements', 'Compliant elements', 'Brand coverage'),
  // Inspections & compliance
  'UX-06-040': score('Score', 'Pass threshold', 'Compliance score margin'),
  // Sales targets & incentives
  'UX-06-041': formula(
    [positive('Target'), field('Actual'), field('Incentive')],
    (target, actual, incentive) => result('Earned incentive', actual >= target ? incentive : 0, 'LKR'),
  ),
  // Training & certificates
  'UX-06-042': expires('Certificate expiry', 'Training validity'),
  // Support
  'UX-06-043': verify('Resolution', 'Accepted', 'Escalated', 'Outlet accepted resolution'),
  // Document center
  'UX-06-044': expires('Expiry', 'Document validity'),
  // Multi-outlet analytics
  'UX-06-045': average('Profit', 'Outlets', 'Profit per outlet'),
  // Business planner
  'UX-06-046': formula(
    [field('Fixed expenses'), positive('Unit selling price'), field('Variable unit cost')],
    (fixed, p, c) =>
      p > c
        ? result('Break-even units', Math.ceil(fixed / (p - c)))
        : decision(false, '', 'Unit price must exceed variable cost'),
  ),
  // AI business assistant
  'UX-06-047': formula([field('Current turnover'), signed('Growth percent')], (n, g) =>
    result('Projected turnover', n * (1 + g / 100), 'LKR', g >= -100, 'Growth cannot fall below −100%'),
  ),
}
