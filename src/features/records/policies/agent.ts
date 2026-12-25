import { today } from '../../../shared/storage.ts'
import {
  type Policy,
  average,
  count,
  day,
  decision,
  difference,
  different,
  equal,
  expires,
  field,
  formula,
  hours,
  limit, remainder,
  match,
  max,
  percent,
  period,
  pick,
  positive,
  progress,
  rate,
  result,
  rule,
  score,
  share,
  stock,
  text,
  threshold,
  units,
  verify,
} from './checks.ts'
export const agent: Record<string, Policy> = {
  // Agent overview
  'UX-05-001': formula(
    [
      field('Attributed sales'),
      field('Available commission'),
      field('Pending commission'),
      percent('Conversion rate'),
    ],
    (sales, free, pending) =>
      result('Commission exposure', free + pending, 'LKR', free + pending <= sales, 'Check eligible sales'),
  ),
  // Agent profile
  'UX-05-002': match('Agent code', 'Registered code', 'Profile linked to agent ID'),
  // Digital agent ID
  'UX-05-003': expires('Credential expiry', 'ID valid for'),
  // Agreement
  'UX-05-004': rule(
    [text('Agreement version'), pick('Acceptance', 'Accepted', 'Declined'), day('Renewal date')],
    ([version, status, d]) =>
      decision(
        status === 'Accepted' && d > today(),
        'Agreement ' + version + ' valid until ' + d,
        'Accept a current agreement',
      ),
  ),
  // Digital storefront
  'UX-05-005': verify(
    'Store status',
    'Approved',
    'Unpublished',
    'Affiliate storefront can receive traffic',
  ),
  // Store customization
  'UX-05-006': max('Featured products', 'Display slots', 'Remaining display slots'),
  // Product catalog
  'UX-05-007': stock('Available inventory', 'Sample allocation', 'Remaining saleable stock'),
  // Commission rates
  'UX-05-008': rate('Eligible sales', 'Rate', 'Commission at effective rate'),
  // Commission calculator
  'UX-05-009': formula(
    [field('Amount'), count('Quantity'), percent('Agent rate'), field('Returned value')],
    (a, n, p, r) =>
      result('Net commission', ((a * n - r) * p) / 100, 'LKR', r <= a * n, 'Returns exceed sales'),
  ),
  // My sales
  'UX-05-010': remainder('Eligible value', 'Refunded portion', 'Net attributed sales'),
  // Assisted orders
  'UX-05-011': stock('Free stock', 'Units', 'Stock after assisted order'),
  // Customers
  'UX-05-012': verify('Consent', 'Opted in', 'Opted out', 'Customer eligible for follow-up'),
  // Leads & pipeline
  'UX-05-013': rate('Pipeline value', 'Win probability', 'Weighted pipeline'),
  // Follow-ups
  'UX-05-014': period('Contact date', 'Due date', 'Follow-up window'),
  // Sales calendar
  'UX-05-015': hours('Visit start', 'Visit end', 'Visit duration'),
  // Earnings
  'UX-05-016': difference('Gross commission', 'Clawbacks', 'Net earnings'),
  // Commission ledger
  'UX-05-017': difference('Commission earned', 'Released amount', 'Commission accrual'),
  // Pending commissions
  'UX-05-018': period('Fulfilled date', 'Release date', 'Commission hold'),
  // Withdrawal request
  'UX-05-019': limit('Withdrawable balance', 'Amount', 'Remaining commission'),
  // Bank accounts
  'UX-05-020': match('Account holder', 'Verified payee', 'Payee name verified'),
  // Payout history
  'UX-05-021': equal('Approved payout', 'Received payout', 'Payout discrepancy'),
  // Statements
  'UX-05-022': formula([field('Opening balance'), field('New earnings'), field('Withdrawn')], (a, b, c) =>
    result('Closing statement', a + b - c, 'LKR', a + b >= c, 'Overdrawn statement'),
  ),
  // Sales targets
  'UX-05-023': progress('Monthly target', 'Achieved', 'Target attainment'),
  // Rank & leaderboard
  'UX-05-024': formula([count('Rank'), count('Agent count')], (rank, n) =>
    result('Agents outranked', n - rank, '', rank <= n, 'Rank exceeds leaderboard size'),
  ),
  // Bonuses
  'UX-05-025': formula(
    [field('Qualifying volume'), positive('Bonus threshold'), field('Award per threshold')],
    (a, b, c) => result('Bonus due', Math.floor(a / b) * c, 'LKR'),
  ),
  // Marketing center
  'UX-05-026': expires('Rights expiry', 'Campaign usage remaining'),
  // QR codes & tracking links
  'UX-05-027': share('Tracked clicks', 'Attributed orders', 'Referral conversion'),
  // Poster generator
  'UX-05-028': verify('Artwork approval', 'Approved', 'Awaiting approval', 'Poster cleared for export'),
  // Campaigns
  'UX-05-029': period('Start', 'End', 'Campaign duration'),
  // Sample requests
  'UX-05-030': stock('Sample allowance', 'Quantity', 'Samples remaining'),
  // Corporate sales & quotations
  'UX-05-031': average('Quote amount', 'Quantity', 'Corporate unit price'),
  // Territory
  'UX-05-032': different('Territory code', 'Excluded code', 'Territory does not conflict'),
  // Outlet opportunities
  'UX-05-033': threshold('Projected monthly sales', 'Break-even sales', 'Headroom above break-even'),
  // Academy
  'UX-05-034': share('Assigned lessons', 'Finished lessons', 'Course progress'),
  // Certificates
  'UX-05-035': score('Exam score', 'Passing score', 'Certificate score margin'),
  // Agent support
  'UX-05-036': max('Response minutes', 'Response SLA', 'SLA remaining', 'minutes'),
  // Sales analytics
  'UX-05-037': average('Sales', 'Orders', 'Average attributed order'),
  // Expense tracker
  'UX-05-038': difference('Expense allowance', 'Amount', 'Expense allowance left'),
  // AI sales assistant
  'UX-05-039': formula(
    [units('Open leads'), percent('Expected conversion'), field('Average sale')],
    (n, p, a) => result('Expected lead revenue', (n * p * a) / 100, 'LKR'),
  ),
}
