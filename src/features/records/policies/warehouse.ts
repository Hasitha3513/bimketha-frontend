import { today } from '../../../shared/storage.ts'
import {
  type Policy,
  average,
  count,
  day,
  decision,
  difference,
  equal,
  expires,
  field,
  formula,
  limit,
  multiply,
  percent,
  period,
  positive,
  range,
  result,
  rule,
  score,
  share,
  stock,
  transfer,
  units,
} from './checks.ts'
export const warehouse: Record<string, Policy> = {
  // Warehouse overview
  'UX-09-001': average('Stock value', 'Available units', 'Mean carrying value'),
  // Suppliers
  'UX-09-002': score('Quality score', 'Required score', 'Supplier qualification margin'),
  // Supplier agreements
  'UX-09-003': period('Start date', 'Expiry date', 'Contract period'),
  // Purchase requisition
  'UX-09-004': period('Request date', 'Required date', 'Procurement lead window'),
  // Quotation comparison
  'UX-09-005': formula(
    [positive('Unit price'), count('Quantity'), field('Freight'), field('Competing total')],
    (p, n, f, alt) => result('Saving against alternative', alt - (p * n + f), 'LKR'),
  ),
  // Purchase order
  'UX-09-006': multiply('Quantity', 'Unit cost', 'Order commitment'),
  // GRN receiving
  'UX-09-007': rule(
    [field('Ordered kg', 'decimal'), field('Received kg', 'decimal'), day('Expiry')],
    ([ordered, received, expiry]) =>
      result(
        'Undelivered weight',
        +ordered - Number(received),
        'kg',
        +received > 0 && +received <= +ordered && expiry >= today(),
        expiry < today() ? 'The lot has expired' : 'Use a positive receipt within the order weight',
      ),
  ),
  // Quality receiving
  'UX-09-008': share('Sampled units', 'Accepted units', 'Acceptance rate'),
  // Bulk zones & bins
  'UX-09-009': limit('Bin capacity kg', 'Weight allocated kg', 'Bin capacity available', 'kg'),
  // Finished goods
  'UX-09-010': stock('Released units', 'Reserved units', 'Sellable units'),
  // Stock reservation
  'UX-09-011': stock('Unreserved stock', 'Requested units', 'Free stock remaining'),
  // Stock transfer
  'UX-09-012': transfer('Source', 'Destination', 'Quantity'),
  // Pick pack dispatch
  'UX-09-013': equal('Units picked', 'Manifest quantity', 'Dispatch discrepancy', 'units'),
  // Cycle count
  'UX-09-014': difference('Counted qty', 'System qty', 'Count adjustment', 'units'),
  // Stock adjustment
  'UX-09-015': stock('Current quantity', 'Quantity', 'Quantity after write-off'),
  // Inventory valuation
  'UX-09-016': multiply('Units valued', 'Weighted unit cost', 'Inventory carrying value'),
  // Expiry & FEFO
  'UX-09-017': rule([day('Earliest eligible expiry'), day('Picked expiry')], ([first, pick]) =>
    decision(
      first === pick && first > today(),
      'FEFO selection confirmed',
      'Use the earliest unexpired eligible batch',
    ),
  ),
  // Supplier returns
  'UX-09-018': stock('Receipt quantity', 'Quantity', 'Units retained from supplier'),
  // Supplier scorecards
  'UX-09-019': formula([percent('On-time delivery'), percent('Quality pass')], (a, b) =>
    result('Mean delivery and quality score', (a + b) / 2, '%'),
  ),
  // Reorder suggestions
  'UX-09-020': formula(
    [
      field('Daily demand'),
      units('Lead days'),
      units('Safety stock'),
      units('Free stock'),
      units('Inbound units'),
    ],
    (d, l, s, f, i) => result('Suggested reorder', Math.max(0, Math.ceil(d * l + s - f - i)), 'units'),
  ),
  // Warehouse sensors
  'UX-09-021': range('Temperature', 'Minimum °C', 'Maximum °C', '°C'),
  // Equipment & calibration
  'UX-09-022': expires('Next service', 'Days to service'),
}
