import { outlets, outletCosts } from '../partners/network.ts'
import { journal } from '../inventory/stock.ts'
import { credits, giftCards } from '../account/services.ts'
import { statements } from '../finance/reconciliation.ts'
import { customers, inactive } from '../account/profiles.ts'
import { approved, allOrders, balance, paid, withdrawals, settings } from '../orders/fulfillment.ts'
import { drawer, shifts } from '../pos/register.ts'
import { availableUnits } from '../inventory/stock.ts'
import { purchases, pouches } from '../warehouse/supply.ts'
import { trial, journals } from '../finance/books.ts'
import { aging } from '../finance/operations.ts'
import { tickets } from '../engagement/service.ts'
import { ensure, today } from '../../shared/storage.ts'
import type { Screen } from './directory.ts'

export type Source = { id: string; label: string; values: Record<string, string | number> }
export function sources(s: Screen): Source[] {
  switch (s.id) {
    case 'UX-06-011':
    case 'UX-06-031':
    case 'UX-06-033': {
      const c=window.BimContent
      const stores=outlets().filter(o=>o.active)
      if(s.id==='UX-06-011') return stores.flatMap(o=>availableUnits(c,o.id).map((qty,i)=>({
        id:o.id+'/SKU-'+(i+1),label:o.name+' · '+c.products[i].name[0],
        values:{Product:c.products[i].name[0], Price:c.products[i].price,'Outlet stock':qty}
      })))
      return stores.map(o=>{
        const receipts=journal().filter(x=>x.outlet===o.id && x.sale)
        const sales=receipts.filter(x=>x.sale!>0)
        const revenue=sales.reduce((n,x)=>n+x.sale!,0)
        const returns=receipts.filter(x=>x.sale!<0).reduce((n,x)=>n-x.sale!,0)
        return {id:o.id,label:o.name,values:{Revenue:revenue,Returns:returns,Transactions:sales.length,
          'Net sales':revenue-returns,'Operating costs':outletCosts(o.id)}}
      })
    }
    case 'UX-06-036':
    case 'UX-12-032':
    case 'UX-13-019':
      return statements().filter(x=>x.state!=='Rejected' && x.net>=0).map(x=>({
        id:x.id,label:x.outlet+' · '+x.state,values:{Collections:x.net,Deductions:x.deduction,
          'Franchise sales':x.net,'Retained fee':x.deduction,'Collected sales':x.net+(x.reversals||0),'Fees due':x.deduction,
          Reversals:x.reversals||0}
      }))
    case 'UX-05-021':
      return withdrawals().filter(x=>x.status==='Paid').map(x=>({id:x.id,label:x.owner,
        values:{'Approved payout':x.amount,'Received payout':x.amount}}))
    case 'UX-05-008':
    case 'UX-05-009':
      return [{id:'plan',label:'Current demo settings',values:{Rate:settings().commission,'Agent rate':settings().commission}}]
    case 'UX-13-021': {
      const issued=[...credits(),...giftCards()].reduce((n,x)=>n+x.amount,0)
      const remaining=customers().reduce((n,u)=>{
        const b=balance(u.ref)
        return n+b.credit+b.cards.reduce((v,c)=>v+c.amount,0)
      },0)
      return [{id:'members',label:'Card & credit balances',values:{'Issued value':issued,'Redeemed value':issued-remaining}}]
    }
    case 'UX-05-017':
    case 'UX-05-022':
    case 'UX-13-018':
    case 'UX-05-001':
    case 'UX-05-019':
    case 'UX-07-008':
    case 'UX-12-026':
      return customers().filter(user=>s.id==='UX-07-008' || approved(user,0)).map((user) => {
        const released=withdrawals().filter(x=>x.owner===user.ref && x.status==='Paid').reduce((n,x)=>n+x.amount,0)
        const b = balance(user.ref)
        const sales = allOrders()
          .filter(({ order: o }) => paid(o) && o.benefits?.agent === user.ref)
          .reduce((n, { order }) => n + (order.benefits?.eligible ?? order.amount), 0)
        return {
          id: user.ref,
          label: user.name,
          values: {
            Member: user.ref, Reference:user.ref,
            'Commission earned':b.commission,'Released amount':released,
            'Opening balance':0,'New earnings':b.commission,Withdrawn:released,
            'Earned commission':b.commission,'Payout requested':b.commission-b.withdrawable,
            'Available commission': b.withdrawable,
            'Pending commission': b.pending,
            'Attributed sales': sales,
            'Withdrawable balance': b.withdrawable,
            'Available points': b.available,
            'Cleared commission': b.withdrawable,
          },
        }
      })
    case 'UX-06-024':
    case 'UX-06-025':
    case 'UX-07-021':
    case 'UX-07-022':
    case 'UX-12-037':
      return shifts()
        .filter((t) => !t.end)
        .map((t) => ({
          id: t.id,
          label: t.device + ' · ' + t.cashier,
          values: {
            Shift: t.id, Reference:t.id,
            Terminal: t.device,
            Cashier: t.cashier,
            'Opening cash': t.opening,
            'Expected cash': drawer(t),
            'Drawer before': drawer(t),
            'Expected float': drawer(t),
          },
        }))
    case 'UX-08-008':
      return [{ id: 'materials', label: 'Pouch stock', values: { 'Material on hand': pouches() } }]
    case 'UX-08-010':
    case 'UX-08-013':
    case 'UX-08-030':
    case 'UX-09-007':
    case 'UX-09-008':
      return purchases()
        .filter(
          (p) =>
            (p.status !== 'Available' || p.expiry >= today()) &&
            p.status ===
              (s.id === 'UX-09-007' ? 'Ordered' : s.id === 'UX-09-008' ? 'Inspection' : 'Available'),
        )
        .map((p) => ({
          id: p.id,
          label: p.supplier + ' · ' + (p.lot || p.id),
          values: {
            Product: window.BimContent.products[p.sku]?.name[0] ?? 'SKU-' + (p.sku + 1),
            'Source batch': p.lot,
            'Pack SKU': String(p.sku + 1),
            'Purchase order': p.id,
            'Ordered kg': p.grams / 1000,
            'Available grams': p.left,
            'Unreserved grams': p.left,
            'Free pouches': pouches(),
            Batch: p.lot,
          },
        }))
    case 'UX-07-024': {
      const c=window.BimContent
      const locations=[{id:'HQ',name:'Head office'},...outlets().filter(x=>x.active && !inactive(x.owner))]
      return locations.flatMap(branch=>availableUnits(c,branch.id).map((qty,i)=>{
        const sku='SKU-'+(i+1)
        return {id:branch.id==='HQ'?sku:branch.id+'/'+sku,label:branch.name+' · '+c.products[i].name[0],
          values:{SKU:sku,'Shelf quantity':qty}}
      }))
    }
    case 'UX-05-007':
    case 'UX-09-011':
    case 'UX-09-012':
    case 'UX-09-014':
    case 'UX-09-020':
    case 'UX-12-008':
    case 'UX-12-039': {
      const c = window.BimContent
      return availableUnits(c).map((qty, i) => ({
        id: 'SKU-' + (i + 1),
        label: c.products[i].name[0],
        values: {
          Product: c.products[i].name[0],
          SKU: 'SKU-' + (i + 1),
          Price: c.products[i].price,
          'Current price': c.products[i].price,
          'Free units': qty,
          'Available units': qty,
          'Unreserved stock': qty,
          'Free stock': qty,
          'Available inventory': qty,
          'Shelf quantity': qty,
          'System qty': qty,
          Location: 'HQ',
          Source: 'HQ',
        },
      }))
    }
    case 'UX-05-010':
    case 'UX-11-007':
    case 'UX-12-011':
    case 'UX-12-013':
      return allOrders()
        .filter(({ order: o }) =>
          s.id === 'UX-05-010' ? !!o.benefits?.agent && paid(o) :
          s.id === 'UX-12-011' ? o.stage === 0 : s.id === 'UX-11-007' ? o.stage === 2 : paid(o),
        )
        .map(({ user, order: o }) => ({
          id: o.id,
          label: user.name + ' · ' + o.id,
          values: {
            Order: o.id,
            Reference: o.id,
            Customer: user.name,
            'Eligible value': o.benefits?.eligible ?? o.amount,
            'Refunded portion':0,
            'Payment due': o.amount,
            'Captured amount': o.amount,
            'Already refunded': 0,
            Amount: o.amount,
          },
        }))
    case 'UX-13-005':
    case 'UX-13-006':
    case 'UX-13-008':
      return aging()
        .filter(
          (d) =>
            d.state === 'Approved' &&
            d.available > 0 &&
            (s.id === 'UX-13-008' || (d.type === 'Invoice') === (s.id === 'UX-13-005')),
        )
        .map((d) => ({
          id: d.id,
          label: d.party + ' · ' + d.ref,
          values: {
            Reference: d.ref,
            'Invoice total': d.available,
            'Supplier bill': d.available,
            'Unallocated payment': d.available,
          },
        }))
    case 'UX-13-013':
    case 'UX-13-014':
    case 'UX-13-015':
    case 'UX-13-017': {
      const b = trial()
      return [
        {
          id: 'books',
          label: 'Current posted books',
          values: {
            'Debit total': b.list.reduce((n, r) => n + Math.max(0, r.value), 0),
            'Credit total': b.list.reduce((n, r) => n + Math.max(0, -r.value), 0),
            Income: b.sales,
            Expenses: b.expenses,
            Assets: b.assets,
            Liabilities: b.liabilities,
            Equity: b.equity + b.result,
            'Unposted journals': journals().filter((j) => j.status === 'Pending').length,
          },
        },
      ]
    }
    case 'UX-15-002':
      return tickets()
        .filter((t) => t.status !== 'Resolved')
        .map((t) => ({ id: t.id, label: t.subject, values: { Subject: t.subject } }))
    default:
      return []
  }
}
export function recheck(s: Screen, reference: string | undefined, names: string[], values: string[]) {
  if (!reference) return
  const current = sources(s).find((x) => x.id === reference)
  ensure(current, 'The linked item is no longer eligible. Select another record.')
  for (const [name, value] of Object.entries(current.values)) {
    const i = names.indexOf(name)
    if (i >= 0)
      ensure(
        typeof value === 'number' ? values[i]?.trim() && +values[i] === value : String(value) === values[i],
        name + ' changed. Reload the linked data before proceeding.',
      )
  }
}
