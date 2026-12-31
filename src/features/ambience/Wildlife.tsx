import { useSyncExternalStore } from 'react'
import { subscribeTheme, isNight } from './appearance'
import { Garden } from './Garden'

export function Wildlife() {
  const night = useSyncExternalStore(subscribeTheme, isNight)
  return <Garden night={night} />
}
