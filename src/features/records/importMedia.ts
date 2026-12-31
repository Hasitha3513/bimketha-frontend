type MediaRow = {line: number; draft: {media: string[]}}

async function available(path: string): Promise<boolean> {
  const image = new Image()
  image.src = path
  const timer = window.setTimeout(() => image.removeAttribute('src'), 8000)
  try {
    await image.decode()
    return image.naturalWidth > 0 && image.naturalHeight > 0
  } finally {
    clearTimeout(timer)
  }
}

// Check the same files that the packaged store can show, four at a time.
export async function mediaErrors(rows: MediaRow[], check = available): Promise<string[]> {
  const paths = [...new Set(rows.map(row => row.draft.media[0]))]
  const failed = new Set<string>()
  for (let i = 0; i < paths.length; i += 4) {
    await Promise.all(paths.slice(i, i + 4).map(async path => {
      try {
        if (/^\/media\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|jpe?g|avif)$/.test(path)
          && await check(path)) return
      } catch {
        // A missing or undecodable image needs correction before review.
      }
      failed.add(path)
    }))
  }
  return rows.filter(row => failed.has(row.draft.media[0]))
    .map(row => 'Line ' + row.line + ': image unavailable. Check the media path and retry.')
}
