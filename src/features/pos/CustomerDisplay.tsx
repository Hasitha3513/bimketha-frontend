import {tillProducts} from '../partners/contracts'
import { BrandSeal } from '../../shared/BrandSeal'
import { useEffect, useState } from 'react'
import { money, photo } from '../admin/ui'
import { subscribe } from '../../shared/storage'
import { basket, shifts } from './register'

type Adjustments = { points: number; discount: number }
const channelName = (id: string) => 'bimketha-till-' + id
export function useAdjustments(id: string, points: number, discount: number) {
  useEffect(() => {
    if (typeof window.BroadcastChannel !== 'function') return
    const channel = new window.BroadcastChannel(channelName(id))
    const send = () => channel.postMessage({ points, discount })
    channel.onmessage = (event) => {
      if (event.data === 'ready') send()
    }
    send()
    return () => {
      channel.postMessage({ points: 0, discount: 0 })
      channel.close()
    }
  }, [id, points, discount])
}
export function CustomerDisplay({ id }: { id: string }) {
  const [, refresh] = useState(0)
  const [adjust, set] = useState<Adjustments>({ points: 0, discount: 0 })
  useEffect(() => {
    const off = subscribe(() => refresh((n) => n + 1))
    if (typeof window.BroadcastChannel !== 'function') return off
    const bus = new window.BroadcastChannel(channelName(id))
    bus.onmessage = (event) => {
      const a = event.data
      if (a && Number.isSafeInteger(a.points) && Number.isSafeInteger(a.discount)) set(a)
    }
    bus.postMessage('ready')
    return () => {
      off()
      bus.close()
    }
  }, [id])
  const session = shifts().find((x) => x.id === id && !x.end)
  const products=tillProducts(session?.outlet||'HQ')
  const lines = session
    ? Object.entries(basket(id))
        .map(([key, n]) => ({ key, n, p: products[+key] }))
        .filter((x) => x.p)
    : []
  const gross = lines.reduce((total, x) => total + x.n * x.p.price, 0)
  return (
    <div className="admin" style={{ display: 'block' }}>
      <main style={{ maxWidth: 850 }}>
        <div className="line">
          <BrandSeal size={48} />
          <h1>BIMKETHA</h1>
          <span className="tag">{session?.device || 'Closed'}</span>
        </div>
        <article className="panel" aria-live="polite">
          {lines.length ? (
            <>
              {lines.map(({ key, p, n }) => (
                <div key={key} className="line">
                  <div className="item">
                    <img alt="" src={photo(p.img)} />
                    <div>
                      <b>{p.name[0]}</b>
                      <small>
                        {p.size} × {n}
                      </small>
                    </div>
                  </div>
                  <strong>{money(p.price * n)}</strong>
                </div>
              ))}
              {!!adjust.discount && <p>Discount − {money(adjust.discount)}</p>}
              {!!adjust.points && <p>Points − {money(adjust.points)}</p>}
              <div className="line">
                <h2>Total</h2>
                <h1>{money(Math.max(0, gross - adjust.discount - adjust.points))}</h1>
              </div>
            </>
          ) : (
            <h2>{session ? 'Welcome · Waiting for the next item' : 'This counter is closed'}</h2>
          )}
        </article>
      </main>
    </div>
  )
}
