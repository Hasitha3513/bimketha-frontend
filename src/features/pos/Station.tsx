import { exportSales, previewSales, importSales } from './transfer'
import { useState, useEffect } from 'react'
import { read, save } from '../../shared/storage'
import { useNotice } from '../admin/controls'
import { pendingSales } from './register'
import { reviewBatch, testDrawer, findScan, weigh } from './station'
import { lotStock } from '../inventory/lots'
import { money } from '../admin/ui'
async function download(install: boolean, report: (value: string) => void) {
  try {
    if (!navigator.serviceWorker) throw Error()
    const reg = await navigator.serviceWorker.register('/bk-sw.js')
    if (reg.installing) await navigator.serviceWorker.ready
    const worker = reg.active
    if (!worker) throw Error()
    const channel = new MessageChannel()
    const id = setTimeout(() => {
      channel.port1.close()
      report('Offline setup timed out. Retry when connected.')
    }, 60000)
    channel.port1.onmessage = (e) => {
      clearTimeout(id)
      channel.port1.close()
      report(e.data)
    }
    worker.postMessage({ mode: 'terminal', install }, [channel.port2])
  } catch {
    report('Offline files need HTTPS or localhost and service worker support.')
  }
}
export function Station({ outlet, device }: { outlet: string; device: string }) {
  const [status, set] = useState('Checking offline files…'),
    [online, connect] = useState(navigator.onLine)
  const key = outlet + '.' + device,
    paper = read<number>('paper.' + key, 80),
    queue = pendingSales().filter((x) => x.outlet === outlet),
    { run, notice } = useNotice()
  useEffect(() => {
    const update = () => connect(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    download(false, set)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return (
    <section className="panel">
      <div className="line">
        <strong>
          {online ? 'Online' : 'Offline · cash only'} · {queue.length} awaiting review
        </strong>
        <span role="status">{status}</span>
      </div>
      {!online && (
        <p>
          Cash up to Rs. 25,000 per bill. No discounts or points. Reconnect before the eleventh receipt.
        </p>
      )}
      {queue.length > 0 && (
        <div className="actions">
          <button
            disabled={!online}
            onClick={() => run(() => reviewBatch(outlet), 'Unreversed receipts reviewed locally')}
          >
            Review unreversed sales
          </button>
          <a
            download={'offline-' + outlet + '.json'}
            href={'data:application/json;charset=utf-8,' + encodeURIComponent(exportSales(outlet))}
          >
            Export receipt queue
          </a>
        </div>
      )}
      <details>
        <summary>Offline access & devices</summary>
        <Transfer key={outlet} outlet={outlet} />
        <div className="tools">
          <button
            disabled={!online || status === 'Installing…'}
            onClick={() => {
              set('Installing…')
              download(true, set)
            }}
          >
            Install offline files
          </button>
          <label>
            Thermal roll
            <select value={paper} onChange={(e) => save('paper.' + key, +e.target.value)}>
              <option value="58">58 mm</option>
              <option value="80">80 mm</option>
            </select>
          </label>
          <button onClick={() => run(() => testDrawer(key), 'Drawer signal simulated. Cash unchanged.')}>
            Test drawer · {read('drawerTests.' + key, 0)}
          </button>
        </div>
        <p>
          Use a keyboard scanner ending in Enter. Select your printer in the print dialog. Receipts stay on
          this browser.
        </p>
      </details>
      {notice}
      <style>
        {'@media print{body:has(.receipt):is([data-receipt-print=current],:not(:has(.receiptCopy))) .admin .receipt{width:' +
          paper +
          'mm;padding:3mm;box-sizing:border-box;color:black;background:white;position:absolute;left:0;top:0}body:has(.receipt):is([data-receipt-print=current],:not(:has(.receiptCopy))) .admin *{visibility:hidden}body:has(.receipt):is([data-receipt-print=current],:not(:has(.receiptCopy))) .admin .receipt,body:has(.receipt):is([data-receipt-print=current],:not(:has(.receiptCopy))) .admin .receipt *{visibility:visible}}'}
      </style>
    </section>
  )
}
export function Scanner({ outlet, add }: { outlet: string; add: (sku: number, qty: number) => void }) {
  const [code, input] = useState(''),
    [mode, pick] = useState('Cashier'),
    [draft, update] = useState<Record<string, number>>({}),
    [packs, set] = useState(1)
  const c = window.BimContent,
    { run, notice } = useNotice()
  const names = Object.entries(draft)
  return (
    <section className="panel">
      <form
        className="tools"
        onSubmit={(e) => {
          e.preventDefault()
          run(
            () => {
              const sku = findScan(code, c.products, lotStock(c, outlet))
              if (mode === 'Cashier') add(sku, packs)
              else update({ ...draft, [sku]: (draft[sku] || 0) + packs })
              input('')
              set(1)
            },
            mode === 'Cashier' ? 'Code read · check the bill below' : 'Practice basket updated',
          )
        }}
      >
        <select
          aria-label="Scanner mode"
          value={mode}
          onChange={(e) => {
            pick(e.target.value)
            update({})
          }}
        >
          <option>Cashier</option>
          <option>Training</option>
          <option>Self scan</option>
        </select>
        <input
          aria-label="Scan code"
          placeholder="SKU-1 or lot code"
          value={code}
          onChange={(e) => input(e.target.value)}
          required
        />
        <button>Scan × {packs}</button>
      </form>
      <details>
        <summary>Weigh whole packs</summary>
        <form
          className="tools"
          onSubmit={(e) => {
            e.preventDefault()
            const d = new FormData(e.currentTarget)
            run(
              () => set(weigh(Number(d.get('gross')), Number(d.get('tare')), Number(d.get('size')))),
              'Pack count set for next scan',
            )
          }}
        >
          <label>
            Gross g<input type="number" min="1" name="gross" required />
          </label>
          <label>
            Tare g<input type="number" min="0" defaultValue={0} name="tare" required />
          </label>
          <label>
            Grams per pack
            <input type="number" min="1" name="size" required />
          </label>
          <button>Calculate packs</button>
        </form>
      </details>
      {mode !== 'Cashier' && (
        <>
          <p>
            {mode === 'Training'
              ? 'Practice scans only. The cashier bill below is live.'
              : 'Hand over each line for cashier review.'}
          </p>
          {names.map(([sku, n]) => (
            <div key={sku} className="line">
              {c.products[+sku].name[0]} × {n} · {money(n * c.products[+sku].price)}
              {mode === 'Self scan' && (
                <button
                  onClick={() =>
                    run(() => {
                      add(+sku, n)
                      const next = { ...draft }
                      delete next[sku]
                      update(next)
                    }, 'Added to cashier bill')
                  }
                >
                  Transfer to bill
                </button>
              )}
            </div>
          ))}
          <button onClick={() => update({})}>Clear scans</button>
        </>
      )}
      {notice}
    </section>
  )
}

function Transfer({ outlet }: { outlet: string }) {
  const [file, select] = useState(''),
    [summary, preview] = useState(''),
    { run, notice } = useNotice()
  return (
    <details className="panel">
      <summary>Receive cash sales from another browser</summary>
      <p>
        Use an unreversed queue exported from another terminal with the same catalog and stock. Import posts
        cash and stock movements here today. Reconcile the source queue separately after confirming success.
      </p>
      <label>
        Receipt file
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const input = e.currentTarget,
              f = input.files?.[0]
            input.value = ''
            select('')
            preview('')
            if (!f) return
            if (f.size > 200000) return preview('File too large.')
            try {
              const data = await f.text(),
                info = previewSales(data, outlet)
              select(data)
              preview(info.count + ' receipts · ' + money(info.amount))
            } catch (error) {
              preview((error as Error).message)
            }
          }}
        />
      </label>
      <p role="status">{summary}</p>
      <button
        disabled={!file}
        onClick={() =>
          run(() => {
            importSales(file, outlet)
            select('')
            preview('')
          }, 'Imported cash and stock movements')
        }
      >
        Post receipt file
      </button>
      {notice}
    </details>
  )
}
