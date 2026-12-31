import { inputs } from '../src/features/records/directory.ts'
const overrides = {
  '05-014': { 'Contact date': '2099-01-01' },
  '09-004': { 'Request date': '2099-01-01' },
  '11-008': { 'Failure date': '2099-01-01' },
  '12-014': { 'Last dispatch': '2099-01-01' },
  '12-041': { 'Dispatch date': '2099-01-01' },
  '05-001': { 'Attributed sales': '200' },
  '05-002': { 'Registered code': 'TEST01', 'Agent code': 'TEST01' },
  '05-009': { 'Returned value': '0' },
  '05-020': { 'Account holder': 'Demo', 'Verified payee': 'Demo' },
  '06-002': { 'Registration number': 'DEMO', 'Registry reference': 'DEMO' },
  '06-009': { Outlet: 'Demo', 'Assigned outlet': 'Demo' },
  '06-046': { 'Unit selling price': '20' },
  '07-002': { Terminal: 'T1', 'Paired terminal': 'T1' },
  '07-005': { 'Scanned code': 'X1', 'SKU barcode': 'X1' },
  '07-006': { 'Membership ID': 'M1', 'Scanned member': 'M1' },
  '07-010': { 'Manager PIN': '' },
  '07-014': { 'Bill total': '30' },
  '07-017': { 'Authorization reference': 'AUTH', 'Capture reference': 'AUTH' },
  '07-028': { Pickup: 'Desk', 'Collection reference': 'Desk' },
  '08-013': { 'Unreserved grams': '250' },
  '08-016': { 'Input grams': '40' },
  '08-017': { 'Packed units': '40' },
  '08-023': { 'Source expiry': '2099-12-31' },
  '08-027': { Batch: 'LOT1', 'QR batch payload': 'LOT1' },
  '09-017': { 'Earliest eligible expiry': '2099-01-01', 'Picked expiry': '2099-01-01' },
  '10-002': { Registration: 'R1', 'Verification reference': 'R1' },
  '11-007': { Order: 'O1', 'Proof order reference': 'O1' },
  '12-006': { 'Submitted identity reference': 'DEMO', 'Reviewed reference': 'DEMO' },
  '12-012': { 'Gateway capture ID': 'TRX', 'Merchant payment ID': 'TRX' },
  '12-013': { 'Captured amount': '50' },
  '12-023': { Agent: 'AG', 'Tracked agent': 'AG' },
  '12-032': { 'Collected sales': '45' },
  '12-051': { Resource: 'SKU', 'Source resource': 'SKU' },
  '12-053': { Timezone: 'Asia/Colombo', Currency: 'LKR' },
  '13-002': { Code: 'ACC' },
  '13-010': { 'Residual value': '0' },
  '13-015': { Assets: '20' },
  '14-008': { 'Agent code': 'AG', 'Encoded agent': 'AG' },
  '14-014': { 'Answer options': 'Tea | Coffee', 'Correct answer': 'Tea' },
  '15-010': { 'Required placeholder': 'member', 'Provided placeholder': 'member' },
}
export function scenario(screen, custom = {}) {
  const data = { ...overrides[screen.id.slice(3)], ...custom }
  let time = 8,
    day = 1
  return inputs(screen).map(({ label, kind, options }, i) => {
    const fallback =
      kind === 'text'
        ? 'Test ' + i
        : kind === 'date'
          ? '2099-01-0' + day++
          : kind === 'time'
            ? '0' + time++ + ':00'
            : kind === 'choice'
              ? options[0]
              : /^(Precision|Unresolved conflicts|Unchecked batch events|Unresolved page links|Remaining duplicates|Unposted journals|Missing section translations)$/.test(
                    label,
                  )
                ? '0'
                : '10'
    return data[label] ?? fallback
  })
}
