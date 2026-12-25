import { prefix } from '../../shared/storage.ts'
import { prepareFiles } from '../../shared/media.ts'
export async function diagnostics() {
  const observations: string[] = []
  async function check(service: string, probe: () => Promise<string>) {
    try {
      observations.push(service + ' · ' + (await probe()))
    } catch {
      observations.push(service + ' · failed. Check permission, storage and network, then retry.')
    }
  }
  await check('Storage', async () => {
    const key = prefix + crypto.randomUUID()
    try {
      localStorage.setItem(key, 'probe')
      if (localStorage.getItem(key) !== 'probe') throw Error('Read failed')
    } finally {
      localStorage.removeItem(key)
    }
    return 'verified'
  })
  await check('Worker', async () => {
    const registration = await navigator.serviceWorker?.getRegistration()
    return registration?.active?.state || 'not active'
  })
  await check('Media', async () => {
    await prepareFiles()
    return 'read verified'
  })
  await check(
    'Capacity',
    async () => String((await navigator.storage?.estimate())?.usage ?? 'unknown') + ' bytes used',
  )
  return observations.join(' · ')
}
