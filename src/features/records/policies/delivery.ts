import {
  type Policy,
  decision,
  equal,
  formula,
  max,
  multiply,
  period,
  pick,
  range,
  result,
  rule,
  stock,
  text,
  units,
} from './checks.ts'
export const delivery: Record<string, Policy> = {
  // Dispatch overview
  'UX-11-001': formula(
    [units('Pending dispatch'), units('In transit'), units('Delivered'), units('Failed delivery')],
    (p, t, d, f) => result('Unresolved deliveries', p + t + f, 'orders'),
  ),
  // Order routing
  'UX-11-002': max('Cost', 'Next routing option', 'Routing saving', 'LKR'),
  // Delivery zones
  'UX-11-003': range('Distance km', 'Zone start', 'Zone end', 'km'),
  // Courier management
  'UX-11-004': multiply('Parcel count', 'Rate', 'Courier charge'),
  // Driver assignments
  'UX-11-005': stock('Driver capacity', 'Assigned parcels', 'Free vehicle capacity'),
  // Live tracking
  'UX-11-006': max('Minutes since update', 'Tracking timeout', 'Tracking validity', 'minutes'),
  // Proof of delivery
  'UX-11-007': rule(
    [text('Order'), text('Proof order reference'), pick('Recipient check', 'Verified', 'Not verified')],
    ([order, proof, state]) =>
      decision(
        order === proof && state === 'Verified',
        'Delivery evidence linked',
        'Verify recipient and order match',
      ),
  ),
  // Failed delivery
  'UX-11-008': period('Failure date', 'Reschedule date', 'Retry window'),
  // COD reconciliation
  'UX-11-009': equal('Expected COD', 'Cash remitted', 'COD discrepancy'),
  // Return to origin
  'UX-11-010': equal('Dispatched units', 'Returned units', 'Outstanding RTO quantity', 'units'),
}
