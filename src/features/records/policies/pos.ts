import {
  type Policy,
  add,
  average,
  confirm,
  decision,
  difference,
  different,
  equal,
  field,
  flag,
  formula,
  limit,
  remainder,
  match,
  max,
  multiply,
  pick,
  positive,
  price,
  result,
  rule,
  stock,
  verify,
} from './checks.ts'
export const pos: Record<string, Policy> = {
  // POS login
  'UX-07-001': verify('Cashier session', 'Active', 'Locked', 'Cashier session marked active'),
  // Outlet & terminal selection
  'UX-07-002': match('Terminal', 'Paired terminal', 'Register belongs to outlet'),
  // Open shift
  'UX-07-003': equal('Opening cash', 'Float counted', 'Opening difference'),
  // Billing terminal
  'UX-07-004': multiply('Basket units', 'Unit price', 'Gross basket'),
  // Barcode & product lookup
  'UX-07-005': match('Scanned code', 'SKU barcode', 'Barcode identifies product'),
  // Customer identification
  'UX-07-006': match('Membership ID', 'Scanned member', 'Member located'),
  // Customer registration
  'UX-07-007': confirm('Customer consent', 'Membership enrollment allowed'),
  // Loyalty redemption
  'UX-07-008': stock('Available points', 'Redeemed points', 'Loyalty points remaining'),
  // Agent attribution
  'UX-07-009': different('Agent code', 'Buying member code', 'Independent referral'),
  // Discount approval
  'UX-07-010': limit('Permitted discount', 'Discount amount', 'Unused approval amount'),
  // Payment selection
  'UX-07-011': rule(
    [pick('Connection', 'Online', 'Offline'), pick('Payment method', 'Cash', 'Card', 'QR', 'Wallet')],
    ([net, method]) =>
      decision(net === 'Online' || method === 'Cash', method + ' available', 'Offline sales require cash'),
  ),
  // Cash payment
  'UX-07-012': limit('Cash tendered', 'Amount', 'Change to return'),
  // Card & QR payment
  'UX-07-013': equal('Terminal response amount', 'Amount', 'Terminal payment variance'),
  // Split payment
  'UX-07-014': formula(
    [positive('Bill total'), field('Cash portion'), field('Card portion'), field('QR portion')],
    (total, cash, card, qr) =>
      result(
        'Unallocated amount',
        total - cash - card - qr,
        'LKR',
        Math.round(100 * total) === Math.round((cash + card + qr) * 100),
        'Split must cover the bill exactly',
      ),
  ),
  // Hold & resume bills
  'UX-07-015': max('Hold minutes', 'Hold limit', 'Hold remaining', 'minutes'),
  // Receipt preview
  'UX-07-016': add('Net purchases', 'Receipt tax', 'Receipt total'),
  // Payment success
  'UX-07-017': match('Authorization reference', 'Capture reference', 'Payment confirmed once'),
  // Payment failure
  'UX-07-018': max('Retry count', 'Retry limit', 'Further retries allowed'),
  // Returns & exchanges
  'UX-07-019': stock('Returnable quantity', 'Quantity', 'Returnable balance'),
  // Manager approval
  'UX-07-020': different('Requesting cashier', 'Approving manager', 'Independent manager review'),
  // Cash in & out
  'UX-07-021': rule(
    [pick('Type', 'Cash in', 'Cash out'), positive('Amount'), field('Drawer before')],
    ([kind, amount, before]) => {
      const n = +before + (kind === 'Cash in' ? +amount : -amount)
      return result('Drawer after', n, 'LKR', n >= 0, 'Insufficient cash')
    },
  ),
  // Close shift
  'UX-07-022': equal('Counted cash', 'Expected cash', 'Closing variance'),
  // Shift report
  'UX-07-023': difference('Gross takings', 'Returns', 'Net shift takings'),
  // Stock availability
  'UX-07-024': stock('Shelf quantity', 'Requested units', 'Remaining POS availability'),
  // Offline mode & sync
  'UX-07-025': flag('Unresolved conflicts', 'Offline conflicts'),
  // Customer display
  'UX-07-026': price('Basket subtotal', 'Display discount', 'Customer display total'),
  // Sales history
  'UX-07-027': remainder('Total', 'Refunded to date', 'Net receipt value'),
  // Click & collect
  'UX-07-028': match('Pickup', 'Collection reference', 'Order ready for handover'),
  // Hardware settings
  'UX-07-029': verify('Peripheral self-test', 'Passed', 'Failed', 'Receipt printer and scanner ready'),
  // Mobile POS
  'UX-07-030': max('Offline basket', 'Mobile transaction limit', 'Mobile limit remaining', 'LKR'),
  // Self checkout
  'UX-07-031': equal('Scanned items', 'Bagging count', 'Unchecked items', 'units'),
  // POS analytics
  'UX-07-032': average('Daily sales', 'Transactions', 'Basket value'),
  // Training mode
  'UX-07-033': verify('Training isolation', 'Sandbox', 'Live', 'Practice transaction excludes real stock'),
}
