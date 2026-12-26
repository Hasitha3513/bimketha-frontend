import { useEffect, useRef, useState, type ComponentType } from 'react'

const message = (en: string, si: string, ta: string) =>
  ({ si, ta }[document.documentElement.lang] || en)

// Keep Vite's ordinary imports and dependency preloads on the happy path.
// A rejected module URL can stay rejected for the lifetime of the document.
export function deferred<P extends object>(
  chunk: string, name: string, load: () => Promise<ComponentType<P>>,
) {
  let loaded: ComponentType<P> | undefined
  let attempt = 0
  async function request() {
    if (loaded) return loaded
    const file = document.querySelector<HTMLMetaElement>('meta[name="bk-' + chunk + '"]')?.content
    try {
      if (attempt && file && /^\/assets\/[\w-]+\.js$/.test(file)) {
        const module = await import(/* @vite-ignore */ file + '?retry=' + attempt)
        if (!module[name]) throw Error('Feature unavailable')
        loaded = module[name] as ComponentType<P>
      } else loaded = await load()
      return loaded
    } catch (error) {
      attempt++
      throw error
    }
  }
  return function Feature(props: P) {
    const [View, setView] = useState(() => loaded)
    const [failed, fail] = useState(false)
    const [generation, retry] = useState(0)
    const host = useRef<HTMLDivElement>(null)
    useEffect(() => {
      if (View) return
      let active = true
      void request().then(component => {
        if (active) setView(() => component)
      }, () => { if (active) fail(true) })
      return () => { active = false }
    }, [generation, View])
    useEffect(() => {
      const node = host.current
      if (!node?.isConnected || !node.closest('dialog[open]')) return
      if (failed || generation) {
        const focus = node.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex]')
        focus?.focus()
      }
    }, [View, failed, generation])
    return <div ref={host} style={{display:'contents'}}>
      {!View && name === 'SignIn' && 'title' in props && 'reason' in props && <>
        <h2 id="mHeading">{String(props.title)}</h2><p id="mWhy">{String(props.reason)}</p>
      </>}
      {View ? <View {...props}/> : failed ? <>
        <p role="alert">{message('Could not load. Check your connection.', 'පූරණය කළ නොහැක. සම්බන්ධතාව පරීක්ෂා කරන්න.', 'ஏற்ற முடியவில்லை. இணைப்பைச் சரிபார்க்கவும்.')}</p>
        <button type="button" className="primary" onClick={() => { fail(false); retry(n => n + 1) }}>
          {message('Try again','නැවත උත්සාහ කරන්න','மீண்டும் முயல்க')}
        </button>
        <button type="button" className="filter" onClick={() => location.reload()}>
          {message('Reload page','පිටුව නැවත පූරණය කරන්න','பக்கத்தைப் புதுப்பிக்கவும்')}
        </button>
      </> : <p role="status" tabIndex={-1}>{message('Loading…','පූරණය වෙමින්…','ஏற்றுகிறது…')}</p>}
    </div>
  }
}
