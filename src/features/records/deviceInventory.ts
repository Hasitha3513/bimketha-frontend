// Counts only. Key names may contain account or terminal identifiers.
export function localCounts(storage: Pick<Storage, 'length' | 'key'>) {
  let records = 0, tickets = 0
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith('bimketha.pos.v1.')) tickets++
    if (key?.startsWith('bimketha.browser.') || key?.startsWith('bimketha.web.1.')) records++
  }
  return {records, tickets}
}

export async function deviceReport(): Promise<string> {
  const notes: string[] = []
  try {
    const {records, tickets} = localCounts(localStorage)
    notes.push('Browser storage keys: ' + records + '. POS queue keys: ' + tickets + '.')
    if (tickets) notes.push('Reconcile queued bills before changing devices or clearing storage.')
  } catch {
    notes.push('Browser storage unavailable.')
  }
  try {
    const names = await caches.keys()
    const shelves = names.filter(name => ['bk-offline-v1','bk-api-shelf'].includes(name) || name.startsWith('bk-terminal-'))
    notes.push('Offline caches: ' + shelves.length + '.')
  } catch {
    notes.push('Cache inventory unavailable.')
  }
  try {
    const files = (await indexedDB.databases()).some(db => db.name === 'bimketha-files')
    notes.push(files ? 'Media database present.' : 'No media database detected.')
  } catch {
    notes.push('Media inventory unavailable.')
  }
  return notes.join(' ')
}
