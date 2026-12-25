// WebKit can fail to persist File objects. Save bytes once and keep references in drafts and history.
const urls = new Map<string, string>()
if (typeof window !== 'undefined') window.addEventListener('pagehide', event => {
  if (event.persisted) return
  for (const url of urls.values()) URL.revokeObjectURL(url)
  urls.clear()
})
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
      if (!urls.has(id)) {
        // Earlier versions stored File objects directly.
        const data = cursor.value
        const blob = data instanceof Blob ? data : new Blob([data.bytes], { type: data.type })
        urls.set(id, URL.createObjectURL(blob))
      }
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
  if (!file.size) throw Error('Empty file')
  if (file.size > (gift ? 8 : 3) * 1024 * 1024) throw Error('File too large')
  const bytes = await file.arrayBuffer()
  if (file.type.startsWith('image/')) {
    const header = new Uint8Array(bytes, 0, Math.min(12, file.size))
    const matches = (...signature:number[]) => signature.every((byte,i) => header[i] === byte)
    const webp = matches(82,73,70,70) && String.fromCharCode(...header.slice(8)) === 'WEBP'
    const valid = file.type === 'image/jpeg' ? matches(255,216,255)
      : file.type === 'image/png' ? matches(137,80,78,71,13,10,26,10) : webp
    if (!valid) throw Error('Image format does not match file type')
    const image = new Image()
    image.src = URL.createObjectURL(file)
    try {
      await image.decode()
      if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 40_000_000)
        throw Error('Unsupported image dimensions')
    } finally {
      URL.revokeObjectURL(image.src)
    }
  }
  const id = crypto.randomUUID(),
    db = await open()
  return new Promise<{ url: string; id: string; type: string }>((ok, fail) => {
    const tx = db.transaction('media', 'readwrite')
    tx.objectStore('media').put({ bytes, type: file.type }, id)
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
