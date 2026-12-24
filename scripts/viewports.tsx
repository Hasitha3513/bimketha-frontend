import { useRef, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
function ResponsivePreview() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [width, resize] = useState(360)
  const [src, open] = useState('/')
  const [size, report] = useState('')
  function measure() {
    const el = frame.current?.contentDocument?.documentElement
    if (el) report('Content ' + el.scrollWidth + ' px / viewport ' + el.clientWidth + ' px')
  }
  useEffect(() => {
    const id = requestAnimationFrame(measure)
    return () => cancelAnimationFrame(id)
  }, [width])
  return (
    <>
      <header>
        <strong>BIM KETHA</strong>
        {Object.entries({ Phone: 360, Tablet: 768, Desktop: 1280 }).map(([device, n]) => (
          <button key={n} data-width={n} aria-pressed={width === n} onClick={() => resize(n)}>
            {device}
          </button>
        ))}
        {Object.entries({
          Storefront: '/',
          Admin: '/admin.html',
          Editor: '/admin.html?studio=recipes',
        }).map(([page, url]) => (
          <button key={url} data-page={url} aria-pressed={src === url} onClick={() => open(url)}>
            {page}
          </button>
        ))}
        <button id="measure" onClick={measure}>
          Check width
        </button>
        <output>{size}</output>
      </header>
      <iframe
        ref={frame}
        title="Responsive preview"
        width={width}
        height={740}
        src={src}
        onLoad={measure}
      />
    </>
  )
}
createRoot(document.getElementById('preview')!).render(<ResponsivePreview />)
