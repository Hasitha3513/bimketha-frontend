import {
  type Policy,
  average,
  decision,
  expires,
  field,
  flag,
  formula,
  match,
  period,
  positive,
  price,
  result,
  rule,
  score,
  share,
  text,
  verify,
} from './checks.ts'
export const marketing: Record<string, Policy> = {
  // Marketing overview
  'UX-14-001': formula([field('Campaign revenue'), positive('Spend')], (r, s) =>
    result('Return on investment', (100 * (r - s)) / s, '%'),
  ),
  // Campaign builder
  'UX-14-002': average('Budget', 'Planned impressions', 'Budget per impression'),
  // Promotions & coupons
  'UX-14-003': price('Qualifying subtotal', 'Coupon percent', 'Price after coupon'),
  // Campaign calendar
  'UX-14-004': period('Start date', 'End date', 'Campaign flight'),
  // Customer segmentation
  'UX-14-005': average('Revenue', 'Members', 'Segment spend per member'),
  // Email SMS push messaging
  'UX-14-006': share('Audience size', 'Consenting recipients', 'Opted-in audience'),
  // Asset library
  'UX-14-007': expires('Usage rights end', 'Licensed usage remaining'),
  // Personalized poster generator
  'UX-14-008': match('Agent code', 'Encoded agent', 'Poster tracking confirmed'),
  // SEO & analytics
  'UX-14-009': share('Visits', 'Search clicks', 'Search click share'),
  // CMS homepage
  'UX-14-010': flag('Missing section translations', 'Translation gaps'),
  // Content preview & publish
  'UX-14-011': verify('Preview approval', 'Approved', 'Changes requested', 'Content ready for publishing'),
  // Course builder
  'UX-14-012': score('Passing score', 'Required minimum', 'Assessment margin'),
  // Training library
  'UX-14-013': share('All lessons', 'Published lessons', 'Published lesson coverage'),
  // Quiz builder
  'UX-14-014': rule([text('Answer options'), text('Correct answer')], ([options, answer]) => {
    const values = options.split('|').map((x) => x.trim().toLowerCase())
    return decision(
      values.length >= 2 &&
        values.every(Boolean) &&
        new Set(values).size === values.length &&
        values.includes(answer.toLowerCase()),
      'Answer key verified',
      'Use two or more distinct options separated by | and select an exact answer',
    )
  }),
  // Certificate management
  'UX-14-015': expires('Expiry', 'Certificate validity'),
  // Training analytics
  'UX-14-016': share('Enrolled', 'Completed', 'Completion rate'),
}
