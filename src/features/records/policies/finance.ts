import {
  type Policy,
  count,
  decision,
  difference,
  equal,
  field,
  flag,
  formula,
  limit, remainder,
  margin,
  pick,
  rate,
  result,
  rule,
  signed,
  text,
  units,
} from './checks.ts'
// The register amount and the requested posting must agree before review.
const allocation = (balance: string, applied: string, label: string) =>
  formula([field(balance), count(applied), count('Amount')], (available, requested, amount) =>
    result(
      label,
      available - requested,
      'LKR',
      amount === requested && requested <= available,
      amount !== requested ? 'Match Amount to ' + applied : applied + ' exceeds ' + balance,
    ),
  )
export const finance: Record<string, Policy> = {
  // Finance overview
  'UX-13-001': formula([signed('Cash balance'), field('Receivables'), field('Payables')], (c, r, p) =>
    result('Net liquid position', c + r - p, 'LKR'),
  ),
  // Chart of accounts
  'UX-13-002': rule(
    [text('Code'), pick('Type', 'Asset', 'Liability', 'Expense', 'Income', 'Equity')],
    ([code, type]) =>
      decision(
        /^[A-Z0-9-]{2,20}$/i.test(code),
        type + ' · ' + (['Asset', 'Expense'].includes(type) ? 'Debit' : 'Credit') + ' normal balance',
        'Use an alphanumeric ledger code',
      ),
  ),
  // General ledger
  'UX-13-003': difference('Debits', 'Credits', 'Net ledger movement'),
  // Journal entries
  'UX-13-004': rule(
    [
      text('Debit account'),
      text('Credit account'),
      count('Debit amount'),
      count('Credit amount'),
      count('Amount'),
    ],
    ([dr, cr, a, b, amount]) =>
      result(
        'Unbalanced journal',
        +a - Number(b),
        'LKR',
        dr.toLowerCase() !== cr.toLowerCase() && +a === +b && +a === +amount,
        'Use distinct accounts and matching amounts',
      ),
  ),
  // Accounts receivable
  'UX-13-005': allocation('Invoice total', 'Receipts applied', 'Open receivable'),
  // Accounts payable
  'UX-13-006': allocation('Supplier bill', 'Payments applied', 'Open payable'),
  // Bank reconciliation
  'UX-13-007': equal('Statement amount', 'Book amount', 'Unmatched bank value'),
  // Payment allocation
  'UX-13-008': allocation('Unallocated payment', 'Allocation', 'Payment remaining'),
  // Expenses & petty cash
  'UX-13-009': limit('Petty cash float', 'Amount', 'Cash after expense'),
  // Fixed assets & depreciation
  'UX-13-010': formula(
    [count('Cost'), units('Residual value'), count('Useful life months'), count('Amount')],
    (c, r, m, amount) =>
      result(
        'Monthly depreciation',
        (c - r) / m,
        'LKR',
        c === amount && c - r >= m,
        c !== amount ? 'Match Amount to Cost' : 'Use a depreciable balance of at least one rupee per month',
      ),
  ),
  // Tax management
  'UX-13-011': rate('Taxable base', 'Tax rate', 'Tax due'),
  // Budget vs actual
  'UX-13-012': formula([count('Budget'), field('Actual')], (budget, actual) =>
    result('Remaining budget', budget - actual, 'LKR'),
  ),
  // Trial balance
  'UX-13-013': equal('Debit total', 'Credit total', 'Trial imbalance'),
  // Profit & loss
  'UX-13-014': difference('Income', 'Expenses', 'Net profit or loss'),
  // Balance sheet
  'UX-13-015': formula([field('Assets'), field('Liabilities'), signed('Equity')], (a, l, e) =>
    result(
      'Balance difference',
      a - l - e,
      'LKR',
      Math.round(a * 100) === Math.round((l + e) * 100),
      'Assets must equal liabilities plus equity',
    ),
  ),
  // Cash flow
  'UX-13-016': difference('Inflows', 'Outflows', 'Net cash movement'),
  // Period closing
  'UX-13-017': flag('Unposted journals', 'Entries blocking close'),
  // Agent commission payout
  'UX-13-018': limit('Earned commission', 'Payout requested', 'Unpaid commission'),
  // Franchise settlement
  'UX-13-019': difference('Franchise sales', 'Retained fee', 'Net settlement due'),
  // Loyalty & referral liability
  'UX-13-020': formula(
    [units('Outstanding points'), field('Value per point'), field('Unpaid referral credits')],
    (p, v, c) => result('Outstanding reward liability', p * v + c, 'LKR'),
  ),
  // Gift card & credit liability
  'UX-13-021': remainder('Issued value', 'Redeemed value', 'Unspent credit liability'),
  // Settlement disputes
  'UX-13-022': limit('Amount', 'Settlement proposal', 'Amount in dispute'),
  // Cost center analytics
  'UX-13-023': margin('Revenue', 'Costs', 'Cost center contribution'),
}
