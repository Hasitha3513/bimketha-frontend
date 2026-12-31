import {
  type Policy,
  average,
  difference,
  different,
  formula,
  limit,
  remainder,
  match,
  multiply,
  positive,
  price,
  rate,
  result,
  threshold,
  units,
} from './checks.ts'
export const distribution: Record<string, Policy> = {
  // Business overview
  'UX-10-001': average('Wholesale sales', 'Orders', 'Average trade order'),
  // Business onboarding
  'UX-10-002': match('Registration', 'Verification reference', 'Trade buyer cleared'),
  // Wholesale catalog
  'UX-10-003': price('List price', 'Volume discount', 'Wholesale unit price'),
  // Bulk ordering
  'UX-10-004': threshold('Ordered units', 'Minimum order', 'Units above minimum'),
  // Quotation requests
  'UX-10-005': multiply('Quantity', 'Quoted rate', 'Proposed quote total'),
  // Credit accounts
  'UX-10-006': remainder('Credit facility', 'Outstanding invoices', 'Remaining facility'),
  // Distributor territories
  'UX-10-007': different('Assigned region', 'Conflicting region', 'Territory available'),
  // Distributor orders
  'UX-10-008': limit('Truck load capacity', 'Order weight', 'Remaining payload', 'kg'),
  // Reseller management
  'UX-10-009': rate('Sales', 'Reseller rate', 'Reseller rebate'),
  // Corporate gifts
  'UX-10-010': multiply('Recipients', 'Cost per hamper', 'Gift commitment'),
  // Route planning
  'UX-10-011': formula(
    [
      positive('Route distance km'),
      positive('Average speed km/h'),
      units('Stops'),
      units('Minutes per stop'),
    ],
    (d, v, n, t) => result('Route duration', Math.ceil((d * 60) / v + n * t), 'minutes'),
  ),
  // Distribution settlements
  'UX-10-012': difference('Gross remittance', 'Trade deductions', 'Distributor settlement'),
  // Performance analytics
  'UX-10-013': rate('Sales', 'Margin', 'Distribution profit'),
}
