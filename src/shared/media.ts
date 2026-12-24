// Store blobs once. Drafts and the version history carry a reference, never a data URL.
const urls = new Map<string, string>()
const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open('bimketha-files', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('media')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
export function media(id: string) {
  return urls.get(id) || ''
}
export async function prepareFiles() {
  const db = await open()
  return new Promise<void>((ok, fail) => {
    const tx = db.transaction('media'),
      req = tx.objectStore('media').openCursor()
    req.onsuccess = () => {
      const cursor = req.result
      if (!cursor) return
      const id = String(cursor.key)
      if (!urls.has(id)) urls.set(id, URL.createObjectURL(cursor.value))
      cursor.continue()
    }
    tx.oncomplete = () => {
      db.close()
      ok()
    }
    tx.onabort = () => {
      db.close()
      fail(tx.error)
    }
  })
}
export async function upload(file: File, gift = false) {
  if (
    !/^(image\/(jpeg|png|webp))$/.test(file.type) &&
    !(gift && /^(audio|video)\/(ogg|webm|mpeg|mp4|wav)$/.test(file.type))
  )
    throw Error('Unsupported file')
  if (file.size > (gift ? 8 : 3) * 1024 * 1024) throw Error('File too large')
  const id = crypto.randomUUID(),
    db = await open()
  return new Promise<{ url: string; id: string; type: string }>((ok, fail) => {
    const tx = db.transaction('media', 'readwrite')
    tx.objectStore('media').put(file, id)
    tx.oncomplete = () => {
      db.close()
      urls.set(id, URL.createObjectURL(file))
      ok({ url: '/bk-image/' + id, id, type: file.type.split('/')[0] })
    }
    tx.onabort = () => {
      db.close()
      fail(tx.error)
    }
  })
}
