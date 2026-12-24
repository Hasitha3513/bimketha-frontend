import { today } from '../../../shared/storage.ts'
import {
  type Policy,
  average,
  capacity,
  confirm,
  count,
  day,
  decision,
  different,
  equal,
  expires,
  field,
  flag,
  formula,
  hours,
  limit,
  match,
  max,
  multiply,
  percent,
  period,
  pick,
  positive,
  result,
  rule,
  share,
  stock,
  units,
} from './checks.ts'
export const packaging: Record<string, Policy> = {
  // Packaging overview
  'UX-08-001': share('Bulk input grams', 'Packed grams', 'Usable yield'),
  // Bulk product master
  'UX-08-002': formula([positive('Nominal weight kg')], (kg) =>
    result('Standard lot weight', kg * 1000, 'g'),
  ),
  // Supplier batches
  'UX-08-003': expires('Expiry date', 'Incoming batch life'),
  // Internal batch creation
  'UX-08-004': formula([positive('Received kg'), field('Rejected kg')], (a, b) =>
    result('Internal lot quantity', (a - b) * 1000, 'g', a >= b, 'Rejection exceeds receipt'),
  ),
  // Batch genealogy
  'UX-08-005': different('Parent batch', 'Child batch', 'Parent linked to finished batch'),
  // Bulk stock
  'UX-08-006': limit('Bulk grams', 'Reserved grams', 'Free bulk', 'g'),
  // Units of measure
  'UX-08-007': formula(
    [positive('Conversion'), positive('Quantity to convert'), units('Precision')],
    (scale, n, digits) =>
      digits <= 6
        ? result('Converted quantity', Number((n * scale).toFixed(digits)))
        : decision(false, '', 'Use up to six decimal places'),
  ),
  // Packaging materials
  'UX-08-008': stock('Material on hand', 'Units', 'Remaining packaging materials'),
  // Packaging specifications & BOM
  'UX-08-009': multiply('Units', 'Grams per pack', 'BOM material demand', 'g'),
  // Packaging order creation
  'UX-08-010': multiply('Planned units', 'Fill grams', 'Total planned fill', 'g'),
  // Packaging orders
  'UX-08-011': stock('Planned units', 'Completed units', 'Unfinished units'),
  // Planning & scheduling
  'UX-08-012': hours('Machine start', 'Machine stop', 'Machine time'),
  // Bulk & material reservation
  'UX-08-013': formula(
    [count('Planned packs'), positive('Grams per pack'), field('Unreserved grams'), units('Free pouches')],
    (n, g, bulk, pouches) =>
      result(
        'Unreserved bulk after run',
        bulk - n * g,
        'g',
        bulk >= n * g && pouches >= n,
        'Insufficient bulk or pouches',
      ),
  ),
  // Staff assignments
  'UX-08-014': average('Planned output', 'Operators', 'Output per operator', 'packs'),
  // Packaging workbench
  'UX-08-015': stock('Planned packs', 'Units', 'Outstanding packs'),
  // Actual output & consumption
  'UX-08-016': formula(
    [
      positive('Input grams'),
      field('Good grams'),
      field('Reject grams'),
      field('Waste grams'),
      field('Returned grams'),
    ],
    (a, b, c, d, e) => {
      const v = Math.round(100 * (a - b - c - d - e)) / 100
      return result('Unaccounted mass', v, 'g', v === 0, 'Balance all input weight')
    },
  ),
  // Finished stock conversion
  'UX-08-017': formula(
    [count('Packed units'), units('Rejected units'), field('Converted cost')],
    (n, r, c) =>
      n > r
        ? result('Cost per released unit', c / (n - r), 'LKR')
        : decision(false, '', 'No releasable output'),
  ),
  // Packaging costing
  'UX-08-018': formula(
    [field('Consumed bulk cost'), field('Material cost'), field('Labour cost'), count('Good packs')],
    (b, m, l, n) => result('Full cost per pack', (b + m + l) / n, 'LKR'),
  ),
  // Labour allocation
  'UX-08-019': formula([count('Crew size'), positive('Labour hours'), field('Hourly wage')], (n, h, w) =>
    result('Allocated labour', n * h * w, 'LKR'),
  ),
  // Wastage & yield
  'UX-08-020': formula([positive('Input kg'), field('Lost kg')], (a, b) =>
    result('Net yield', ((a - b) * 100) / a, '%', b <= a, 'Waste exceeds input'),
  ),
  // Variance management
  'UX-08-021': formula([positive('Expected kg'), field('Actual kg'), percent('Tolerance')], (a, b, t) =>
    result(
      'Mass variance',
      (100 * (b - a)) / a,
      '%',
      Math.abs(b - a) <= (a * t) / 100,
      'Variance exceeds tolerance',
    ),
  ),
  // Quality inspection
  'UX-08-022': max('Defects found', 'Permitted defects', 'Defect headroom'),
  // Batch release
  'UX-08-023': rule(
    [
      pick('Quality disposition', 'Approved', 'Pending', 'Rejected'),
      day('Source expiry'),
      day('Finished expiry'),
    ],
    ([state, source, finish]) =>
      decision(
        state === 'Approved' && source >= finish && finish > today(),
        'Within parent shelf life',
        'Release requires QC and a current expiry within source life',
      ),
  ),
  // Quarantine
  'UX-08-024': stock('Affected quantity', 'Isolated quantity', 'Units awaiting isolation'),
  // Shelf life
  'UX-08-025': period('Packed date', 'Use by', 'Shelf life'),
  // Product recall
  'UX-08-026': equal('Traceable units', 'Accounted units', 'Untraced recall stock', 'units'),
  // Barcode & QR labels
  'UX-08-027': match('Batch', 'QR batch payload', 'Label matches the batch'),
  // Label designer
  'UX-08-028': confirm('Ingredients and batch details checked', 'Label ready for proof print'),
  // Label print history
  'UX-08-029': max('Quantity', 'Approved print count', 'Unused print allowance'),
  // Capacity calculator
  'UX-08-030': capacity('Available grams', 'Unit fill grams', 'Theoretical pack output'),
  // Material requirements
  'UX-08-031': multiply('Target units', 'Pouches per unit', 'Pouches required', 'pieces'),
  // Demand forecast
  'UX-08-032': formula(
    [units('Forecast units'), units('Available stock'), units('Incoming units')],
    (n, f, i) => result('Required run', Math.max(n - f - i, 0), 'packs'),
  ),
  // Packaging analytics
  'UX-08-033': formula([units('Output'), field('Cost per unit'), percent('Reject rate')], (n, c, r) =>
    result('Estimated reject cost', (n * c * r) / 100, 'LKR'),
  ),
  // Packaging audit
  'UX-08-034': flag('Unchecked batch events', 'Events awaiting reconciliation'),
}
