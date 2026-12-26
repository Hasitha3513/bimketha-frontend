import { Operations } from '../operations/Operations'
import { Staff } from './Staff'
import { allowed,staff } from './assignments'
import { logo } from '../../shared/brand'
import { Quotes, Delivery, Poster } from '../trade/Trade'
import { Designer } from '../packaging/Designer'
import { Analytics } from '../analytics/Analytics'
import { Automation, useRules } from '../automation/Automation'
import { Find } from './Find'
import { People } from '../people/People'
import { useEffect, useReducer, useState } from 'react'
import {
  Boxes,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Store,
  Package,
  Receipt,
  Truck,
  BookOpen,
  Tag,
  Globe,
  Settings2,
  MessagesSquare,
  Layers,
  SunMoon,
  Zap,
} from 'lucide-react'
import { Inventory } from '../inventory/Inventory'
import { Orders, displayStatus, webOrders } from '../orders/Orders'
import { Network } from '../partners/Network'
import { Customers } from '../customers/Customers'
import { Terminal } from '../pos/Terminal'
import { Packaging } from '../packaging/Packaging'
import { Reports } from '../finance/Reports'
import { Workspace } from '../records/Workspace'
import { subscribe, read, save, prefix } from '../../shared/storage'
import { customers } from '../account/profiles.ts'
import { Metrics, Grid, Empty, money } from './ui'

import { Warehouse } from '../warehouse/Warehouse'
import { Rewards } from '../rewards/Rewards'
import { Finance } from '../finance/Finance'
import { Governance } from '../governance/Governance'
import { Engagement } from '../engagement/Engagement'
const pages = [
  ['overview', 'Overview', LayoutDashboard, Overview],
  ['rewards', 'Rewards & payouts', Tag, Rewards],
  ['orders', 'Orders', ShoppingBag, Orders],
  ['customers', 'Customers', Users, Customers],
  ['inventory', 'Inventory', Boxes, Inventory],
  ['pos', 'Point of sale', Store, Terminal],
  ['warehouse', 'Procurement', Truck, Warehouse],
  ['packaging', 'Packaging', Package, Packaging],
  ['applications', 'Partners', Truck, Network],
  ['quote', 'Trade quotes', Receipt, Quotes],
  ['delivery', 'Delivery routes', Truck, Delivery],
  ['poster', 'Poster studio', Globe, Poster],
  ['labels', 'Label designer', Tag, Designer],
  ['people', 'People & payroll', Users, People],
  ['finance', 'Finance', Receipt, Finance],
  ['analytics', 'Forecasts & scenarios', Layers, Analytics],
  ['reports', 'Reports', Receipt, Reports],
  ['engagement', 'Customer services', MessagesSquare, Engagement],
  ['automation', 'Automation', Zap, Automation],
  ['governance', 'Approvals & audit', Settings2, Governance],
  ['operations', 'Operations desk', Layers, Operations],
  ['records', 'Workspaces', Layers, Workspace],
] as const
const shop = [
  ['site', 'Website editor', Globe],
  ['catalog', 'Catalog', Boxes],
  ['recipes', 'Recipe book', BookOpen],
  ['offers', 'Offers & popups', Tag],
  ['flash', 'Flash sales', Zap],
  ['features', 'Customer features', Settings2],
  ['insights', 'Activity & reviews', MessagesSquare],
] as const
const route = () => pages.find((p) => p[0] === location.hash.slice(1).split('?')[0]) || pages[0]
export default function Admin() {
  const failure = useRules()
  const [pageKey, setPageKey] = useState(location.hash)
  const [page, select] = useState(route),
    [, refresh] = useReducer((n) => n + 1, 0)
  const [id, title, , Screen] = page
  const manager=staff()===undefined
  useEffect(() => {
    function navigate() {
      setPageKey(location.hash)
      select(route())
      window.scrollTo(0, 0)
    }
    function update(e: StorageEvent) {
      if (e.key === prefix + 'releases') location.reload()
    }
    window.addEventListener('storage', update)
    window.addEventListener('hashchange', navigate)
    const off = subscribe(refresh)
    return () => {
      off()
      window.removeEventListener('storage', update)
      window.removeEventListener('hashchange', navigate)
    }
  }, [])
  useEffect(() => {
    document.title = title + ' · BIMKETHA'
  }, [title])
  return (
    <div className={'admin ' + (read('contrast', false) ? 'contrast' : '')}>
      <aside>
        <a className="brand" href="#overview">
          <img src={logo} alt="" />
          BIMKETHA
        </a>
        <nav aria-label="Business">
          {pages.filter(([key])=>allowed(key)).map(([key, label, Icon]) => (
            <a aria-current={id === key ? 'page' : undefined} key={key} href={'#' + key}>
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        {manager && <><h3>Online store</h3>
        <nav aria-label="Manage website">
          {shop.map(([key, label, Icon]) => (
            <a key={key} href={'?studio=' + key}>
              <Icon />
              {label}
            </a>
          ))}
        </nav></>}
      </aside>
      <main>
        <header>
          <div>
            <small>ADMINISTRATION</small>
            <h1>{title}</h1>
          </div>
          <div className="actions">
            {manager && <Find
              links={[
                ...pages.map(([id, label]) => ({ label, detail: 'Administration', href: '#' + id })),
                ...shop.map(([id, label]) => ({ label, detail: 'Store editor', href: '?studio=' + id })),
              ]}
            />}
            <button aria-label="Toggle contrast" onClick={() => save('contrast', !read('contrast', false))}>
              <SunMoon size={18} />
            </button>
            <a className="primary" target="_blank" rel="noopener" href="/">
              Open shop
            </a>
          </div>
        </header>
        <p className="localNote">Local workspace · Use sample data. Changes stay in this browser.</p>
        {failure && <p role="alert">{failure}</p>}
        <Staff/>
        {allowed(id) ? <Screen key={pageKey+':'+(staff()?.id||'')} /> :
          <p role="alert">This workspace is unavailable for the selected demo role.</p>}
      </main>
    </div>
  )
}

function Overview() {
  const site = window.BimContent,
    orders = webOrders()
  return (
    <>
      <Metrics
        values={[
          ['Listed products', site.products.filter((p) => !p.hidden).length],
          ['Customers', customers().length],
          ['Website orders', orders.length],
          ['To review', orders.filter((x) => x.order.stage === 0).length],
        ]}
      />
      <h2>Manage the store</h2>
      <div className="launch">
        {shop.slice(1, 5).map(([key, label, Icon]) => (
          <a href={'?studio=' + key} key={key}>
            <Icon size={20} />
            {label}
          </a>
        ))}
      </div>
      <div className="line">
        <h2>Website orders</h2>
        <a href="#orders">Manage orders</a>
      </div>
      {orders.length ? (
        <Grid head={['Order', 'Customer', 'Status', 'Amount']}>
          {orders.slice(0, 8).map(({ user, order: o }) => (
            <tr key={user.ref + o.id}>
              <td>{o.id}</td>
              <td>{user.name}</td>
              <td>{displayStatus(o)}</td>
              <td>{money(o.amount)}</td>
            </tr>
          ))}
        </Grid>
      ) : (
        <Empty text="Orders from the customer shop appear here after checkout." />
      )}
      <div className="line">
        <h2>Content and appearance</h2>
        <a href="?studio=versions">Version history</a>
      </div>
      <div className="actions">
        {[
          ['home', 'Homepage'],
          ['style', 'Appearance'],
          ['blocks', 'Sections'],
          ['features&feature=seasons', 'Seasonal themes'],
          ['gifts', 'Gifting'],
          ['nav', 'Navigation'],
          ['footer', 'Contact & footer'],
        ].map(([key, name]) => (
          <a key={key} href={'?studio=' + key}>
            {name}
          </a>
        ))}
      </div>
    </>
  )
}
