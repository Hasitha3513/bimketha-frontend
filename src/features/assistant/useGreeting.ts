import { useEffect, useRef, useState } from 'react'
import { greetings } from './identity'

const mutedKey = 'bimketha.greetings.muted'
function wasMuted() {
  try {
    return sessionStorage.getItem(mutedKey) === '1'
  } catch {
    return false
  }
}

// Keep time and message selection separate from the language of the current render.
export function useGreeting(enabled: boolean) {
  const [muted, setMuted] = useState(wasMuted)
  const [index, setIndex] = useState<number | null>(null)
  const bubble = useRef<HTMLDivElement>(null)
  const next = useRef(0)
  useEffect(() => {
    if (!enabled || muted) return
    let timer: number
    let lastScroll = -Infinity
    const onScroll = () => {
      lastScroll = performance.now()
      if (bubble.current && !bubble.current.matches(':focus-within')) setIndex(null)
    }
    function show() {
      if (document.hidden || document.querySelector('dialog[open], #header [aria-expanded=true]') ||
          performance.now() - lastScroll < 1800) {
        timer = window.setTimeout(show, 2200)
        return
      }
      setIndex(next.current)
      next.current = (next.current + 1) % greetings.length
      timer = window.setTimeout(hide, 8500)
    }
    function hide() {
      if (bubble.current?.matches(':focus-within, :hover')) {
        timer = window.setTimeout(hide, 1200)
        return
      }
      setIndex(null)
      timer = window.setTimeout(show, 26000)
    }
    timer = window.setTimeout(show, 4500)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled, muted])

  function mute() {
    setMuted(true)
    setIndex(null)
    try {
      sessionStorage.setItem(mutedKey, '1')
    } catch {
      // The in-memory preference still works when browser storage is blocked.
    }
  }
  return { index: enabled ? index : null, bubble, mute, hide: () => setIndex(null) }
}
