// Scanner input is data. Never navigate to a scanned URL.
export function referralCode(raw:string):string|null {
  const text=raw.trim()
  if(!text)return null
  const delimiter=text.indexOf('?')
  const codes=delimiter<0?[text]:new URLSearchParams(text.slice(delimiter+1).split('#')[0]).getAll('ref')
  return codes.length===1 && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(codes[0]) ? codes[0].toLowerCase() : null
}
