import {
  type Policy,
  average,
  confirm,
  count,
  decision,
  different,
  equal,
  expires,
  field,
  flag,
  formula,
  limit,
  remainder,
  margin,
  match,
  max,
  percent,
  period,
  pick,
  positive,
  price,
  progress,
  rate,
  result,
  rule,
  score,
  share,
  shareValue,
  stock,
  text,
  threshold,
  units,
  verify,
} from './checks.ts'
export const office: Record<string, Policy> = {
  // Executive overview
  'UX-12-001': margin('Revenue', 'Cost of sales', 'Group gross margin'),
  // Universal approval center
  'UX-12-002': different('Submitted by', 'Reviewed by', 'Independent approval recorded'),
  // Business targets
  'UX-12-003': progress('Target', 'Actual', 'Business target attainment'),
  // Customer 360
  'UX-12-004': average('Lifetime spend', 'Completed orders', 'Customer basket average'),
  // Users & roles
  'UX-12-005': different('User', 'Granting operator', 'Role approved independently'),
  // Identity reviews
  'UX-12-006': match('Submitted identity reference', 'Reviewed reference', 'Identity references agree'),
  // Products & variants
  'UX-12-007': different('Parent SKU', 'Variant SKU', 'Distinct variant confirmed'),
  // Pricing & price lists
  'UX-12-008': price('Current price', 'Proposed discount', 'Effective channel price'),
  // Product profitability
  'UX-12-009': margin('Net sales', 'Cost of goods sold', 'Product margin'),
  // Orders command center
  'UX-12-010': equal('Requested lines', 'Allocated lines', 'Unallocated order lines', 'lines'),
  // Manual payment review
  'UX-12-011': equal('Payment due', 'Bank receipt total', 'Unverified amount'),
  // Online payment transactions
  'UX-12-012': match('Gateway capture ID', 'Merchant payment ID', 'Capture linked to merchant record'),
  // Returns & refund approvals
  'UX-12-013': formula(
    [positive('Captured amount'), field('Already refunded'), positive('Requested refund')],
    (paid, prior, request) =>
      result(
        'Refundable after approval',
        paid - prior - request,
        'LKR',
        Math.round(paid * 100) >= Math.round((prior + request) * 100),
        'Refund exceeds captured balance',
      ),
  ),
  // Subscriptions
  'UX-12-014': period('Last dispatch', 'Next delivery', 'Subscription interval'),
  // Loyalty rule builder
  'UX-12-015': shareValue('Qualifying spend', 'Spend per point', 'Points to award'),
  // Membership tiers
  'UX-12-016': threshold('Member score', 'Tier minimum', 'Tier qualification margin'),
  // Referral rule builder
  'UX-12-017': different('Referrer ID', 'Referred account', 'No direct self-referral'),
  // Wallet & gift cards
  'UX-12-018': limit('Card balance', 'Redemption', 'Remaining stored value'),
  // Agent applications
  'UX-12-019': confirm('Applicant verification', 'Agent ready for agreement'),
  // Agent network
  'UX-12-020': rate('Sales', 'Network rate', 'Network earnings'),
  // Agent agreement
  'UX-12-021': expires('Expiry', 'Agreement renewal countdown'),
  // Agent storefront moderation
  'UX-12-022': verify('Moderation result', 'Cleared', 'Changes needed', 'Agent storefront cleared'),
  // Sales attribution
  'UX-12-023': match('Agent', 'Tracked agent', 'Sales attribution verified'),
  // Commission rule builder
  'UX-12-024': rate('Eligible value', 'Rate percent', 'Accrued commission'),
  // Commission simulator
  'UX-12-025': formula(
    [field('Gross sales'), field('Excluded sales'), percent('Rate percent')],
    (a, b, r) =>
      result('Proposed commission', ((a - b) * r) / 100, 'LKR', b <= a, 'Exclusions exceed sales'),
  ),
  // Withdrawals & payouts
  'UX-12-026': limit('Cleared commission', 'Amount requested', 'Balance after payout'),
  // Agent performance
  'UX-12-027': average('Sales', 'Active agents', 'Revenue per active agent'),
  // Affiliate management
  'UX-12-028': margin('Sales', 'Commission', 'Affiliate contribution rate'),
  // Franchise applications
  'UX-12-029': threshold('Available investment', 'Required capital', 'Application capital margin'),
  // Franchise network
  'UX-12-030': threshold('Permitted outlets', 'Outlets', 'Additional outlet allowance'),
  // Outlet control
  'UX-12-031': average('Revenue', 'Stock', 'Revenue per stocked unit'),
  // Franchise settlement
  'UX-12-032': formula([field('Collected sales'), field('Fees due'), field('Reversals')], (s, f, r) =>
    result('Outlet remittance', s - f - r, 'LKR', s >= f + r, 'Review negative settlement'),
  ),
  // Fees & royalties
  'UX-12-033': rate('Eligible turnover', 'Fee percent', 'Fees receivable'),
  // Compliance inspection
  'UX-12-034': score('Inspection score', 'Minimum score', 'Compliance margin'),
  // POS command center
  'UX-12-035': share('Terminals', 'Active shifts', 'Utilisation'),
  // POS terminal devices
  'UX-12-036': max('Hours since sync', 'Offline allowance', 'Device time remaining', 'hours'),
  // POS cash variance
  'UX-12-037': equal('Expected float', 'Counted float', 'Unresolved drawer variance'),
  // POS refund review
  'UX-12-038': limit('Original POS sale', 'Requested return', 'Sale balance after return'),
  // Inventory control
  'UX-12-039': stock('Available units', 'Requested units', 'Inventory headroom'),
  // Supplier procurement
  'UX-12-040': limit('Procurement budget', 'Amount', 'Budget after commitment'),
  // Delivery control
  'UX-12-041': period('Dispatch date', 'ETA', 'Planned delivery window'),
  // Business expansion map
  'UX-12-042': average('Projected revenue', 'Proposed locations', 'Forecast revenue per site'),
  // Marketing campaigns
  'UX-12-043': formula([positive('Budget'), field('Revenue')], (spend, sales) =>
    result('Campaign return', (100 * (sales - spend)) / spend, '%'),
  ),
  // Visual CMS builder
  'UX-12-044': flag('Unresolved page links', 'Broken links'),
  // Marketing asset library
  'UX-12-045': expires('License end', 'Marketing license remaining'),
  // Academy administration
  'UX-12-046': share('Invited learners', 'Active learners', 'Academy participation'),
  // HR & payroll
  'UX-12-047': remainder('Amount', 'Payroll deductions', 'Net pay'),
  // Document vault
  'UX-12-048': expires('Expiry', 'Vault retention remaining'),
  // Workflow automation
  'UX-12-049': different('Trigger event', 'Emitted event', 'No direct automation loop'),
  // Fraud & risk cases
  'UX-12-050': max('Observed risk score', 'Allowed score', 'Risk threshold margin'),
  // Audit log
  'UX-12-051': match('Resource', 'Source resource', 'Audit source verified'),
  // Integration health
  'UX-12-052': score('Availability', 'SLA percent', 'Availability headroom'),
  // System settings
  'UX-12-053': rule(
    [pick('Default locale', 'English', 'සිංහල', 'தமிழ்'), text('Timezone'), text('Currency')],
    ([language, zone, currency]) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: zone })
        return decision(
          /^[A-Z]{3}$/.test(currency),
          language + ' · ' + currency + ' · ' + zone,
          'Supply a three-letter currency code',
        )
      } catch {
        return decision(false, '', 'Invalid time zone')
      }
    },
  ),
  // Security & backup
  'UX-12-054': verify('Restore test', 'Passed', 'Failed', 'Restore rehearsal recorded'),
  // Custom reports
  'UX-12-055': rate('Revenue', 'Margin', 'Gross profit in report'),
  // Data quality center
  'UX-12-056': flag('Remaining duplicates', 'Duplicate records'),
  // AI executive assistant
  'UX-12-057': formula([positive('Current sales'), field('Prior sales')], (current, prior) =>
    result(
      current >= prior ? 'Growth since prior period' : 'Shortfall to investigate',
      current - prior,
      'LKR',
    ),
  ),
  // Business simulator
  'UX-12-058': formula(
    [count('Forecast orders'), field('Average order'), field('Scenario expenses')],
    (n, v, e) => result('Simulated operating result', n * v - e, 'LKR'),
  ),
  // Digital twin
  'UX-12-059': formula(
    [units('Daily capacity'), units('Daily demand'), units('Days simulated'), units('Starting inventory')],
    (cap, demand, n, initial) =>
      result('Projected stock surplus or shortfall', initial + n * (cap - demand), 'units'),
  ),
}
