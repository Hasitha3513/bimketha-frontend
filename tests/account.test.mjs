import { orderStatus } from '../src/features/orders/status.ts'
import { feature } from '../scripts/features.mjs'
// Exercise account rendering and state changes with isolated, fictional customer records.
import { strict as assert } from 'node:assert'
import { runInNewContext, Script } from 'node:vm'
const source = feature('account/customer.js')
const app = feature('storefront/app.js')
const start = app.indexOf('const icon =')
const end = app.indexOf('const N =', start)
assert.ok(start >= 0 && end > start, 'storefront button helpers must be available')
const markup = app.slice(start, end)
const products = [
  { name: ['Tea', 'තේ', 'தேநீர்'], price: 1000, img: 'tea.jpeg' },
  { name: ['Spice', 'කුළුබඩු', 'மசாலா'], price: 500, img: 'spice.jpeg' },
]
for (let lang = 0; lang < 3; lang++) {
  let active = true,
    screen = '',
    redirected = false,
    bag = 0,
    reordered = -1,
    tracked = -1
  const values = {
    addresses: ['Sample Street 1', 'Sample Street 2'],
    orders: [
      { id: 'BK-1102', stage: 1, amount: 1500, items: { 0: 1, 1: 1 } },
      { id: 'BK-1101', stage: 3, amount: 1000, items: { 0: 1 } },
    ],
  }
  const fakeEl = {
    setAttribute() {},
    focus() {},
    insertAdjacentHTML() {},
    querySelector() {
      return null
    },
  }
  const listing = { innerHTML: '', insertAdjacentHTML() {} }
  const ctx = {
    orderStatus,
    lang,
    t: (...v) => v[lang],
    tr: (v) => v[lang],
    esc: (s) => String(s).replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
    BK: {
      member: { displayName: '<Test>' },
      write: async (k, v) => {
        values[k] = v
        return true
      },
    },
    Member: {
      active: () => active,
      block: () => {
        if (!active) redirected = true
        return !active
      },
    },
    site: {
      club: { recipes: [], kitchen: true, play: true, delivery: true, plans: true },
      gifts: true,
      showLang: true,
      showTheme: true,
      motion: true,
      popup: true,
    },
    Club: {
      art: () => '',
      name: () => 'Explore',
      day: () => '2026-01-01',
      reorder: (i) => (reordered = i),
      delivery: (i) => (tracked = i),
    },
    ClubData: {
      labels: {
        plans: ['Plans', 'Plans', 'Plans'],
        delivery: ['Track', 'Track', 'Track'],
        play: ['Play', 'Play', 'Play'],
        kitchen: ['Recipes', 'Recipes', 'Recipes'],
      },
    },
    names: ['English', 'සිංහල', 'தமிழ்'],
    shopNight: false,
    appearance: () => 'auto',
    matchMedia: () => ({ matches: false }),
    get: (k, d) => structuredClone(values[k] ?? d),
    available: () => [],
    P: products,
    likes: [1],
    isPreview: false,
    paths: new Proxy({}, { get: () => '' }),
    dlg: { open: true, querySelector: () => fakeEl, querySelectorAll: () => [], setAttribute() {} },
    $: (k) => (k === 'cuOrders' ? listing : null),
    show: (title, body) => {
      screen = body
    },
    toast() {},
    mini: (i) => products[i].name[lang],
    wish: () => 'Liked',
    N: () => Array(8).fill('Account'),
    wrapArt: () => 'image.webp',
    giftTitle: () => 'Gift',
    stages: () => ['Pending', 'Confirmed', 'Dispatched', 'Delivered'],
    gCostLabel: () => 'Delivery',
    demo: () => 'Demo',
    all: () => 'All',
    addText: () => 'Add',
    money: (n) => 'Rs ' + n,
    add: () => bag++,
    count: () => bag,
  }
  const customer = runInNewContext(markup + '\n' + source + '\nCustomer', ctx)
  const check = (s) => {
    assert(!s.includes('undefined'))
    for (const [, code] of s.matchAll(/data-shop-click="([^"]*)"/g))
      new Script('(function(){' + code + '})')
  }
  for (const v of ['home', 'wishlist', 'collection', 'rewards', 'preferences', 'addresses', 'orders']) {
    customer.open(v)
    check(screen)
  }
  check(listing.innerHTML)
  assert.match(listing.innerHTML, /BK-1101/)
  customer.filter(1)
  assert.match(listing.innerHTML, /BK-1102/)
  assert.doesNotMatch(listing.innerHTML, /BK-1101/)
  customer.filter(2)
  assert.match(listing.innerHTML, /BK-1101/)
  assert.doesNotMatch(listing.innerHTML, /BK-1102/)
  customer.filter(3)
  check(listing.innerHTML)
  assert.equal(listing.innerHTML.split('cuProduct').length - 1, 2)
  customer.addOne(0)
  assert.equal(bag, 1)
  customer.orderAction(1, true)
  assert.equal(reordered, 1)
  customer.orderAction(0, false)
  assert.equal(tracked, 0)
  customer.open('addresses')
  customer.confirmRemove(1)
  check(screen)
  customer.editAddress(0)
  check(screen)
  const el = () => ({ disabled: false, isConnected: true })
  await customer.saveAddress(el(), 1, 'default')
  assert.equal(values.addresses[0], 'Sample Street 2')
  await customer.saveAddress(el(), 0, 'remove')
  assert.deepEqual(values.addresses, ['Sample Street 1'])
  const save = el()
  save.form = { elements: { street: { value: '  New   address  ' }, primary: { checked: true } } }
  await customer.saveAddress(save, -1, 'edit')
  assert.equal(values.addresses[0], 'New address')
  active = false
  customer.open('orders')
  assert(redirected)
}
console.log(
  'PASS · account views in three languages, inline actions, order filters, buy again, tracking, default addresses and guest gating',
)
