import {
  type Policy,
  different,
  formula,
  match,
  max,
  percent,
  period,
  result,
  score,
  share,
  threshold,
  units,
  verify,
} from './checks.ts'
export const governance: Record<string, Policy> = {
  // Support inbox
  'UX-15-001': max('Minutes waiting', 'First response target', 'Time to first response breach', 'minutes'),
  // Ticket details
  'UX-15-002': verify('Customer outcome', 'Resolved', 'Reopened', 'Resolution acknowledged'),
  // Knowledge base
  'UX-15-003': share('Article views', 'Helpful votes', 'Helpfulness'),
  // Privacy requests
  'UX-15-004': period('Request date', 'Response deadline', 'Privacy response window'),
  // Risk case review
  'UX-15-005': max('Risk score', 'Escalation threshold', 'Risk tolerance'),
  // Role & permissions
  'UX-15-006': different('Role', 'Excluded role', 'Separation of duties checked'),
  // Approval policies
  'UX-15-007': threshold('Approver limit', 'Request amount', 'Unused approval authority'),
  // Feature flags
  'UX-15-008': formula([units('Target users'), percent('Rollout percent')], (n, p) =>
    result('Enabled audience', Math.floor((n * p) / 100), 'users'),
  ),
  // Configuration versions
  'UX-15-009': different('Version', 'Prior version', 'New configuration revision'),
  // Notification templates
  'UX-15-010': match('Required placeholder', 'Provided placeholder', 'Template token resolved'),
  // Device management
  'UX-15-011': verify('Device authorization', 'Authorized', 'Revoked', 'Device eligible for demo session'),
  // System health
  'UX-15-012': score('Availability', 'Service objective', 'Service margin'),
  // Backup & recovery
  'UX-15-013': verify('Restore test', 'Passed', 'Failed', 'Recovery test completed'),
  // Business continuity
  'UX-15-014': max('Recovery minutes', 'Recovery target', 'Recovery time headroom', 'minutes'),
}
