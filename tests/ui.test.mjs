import { test, after, afterEach, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'https://shop.example.test/admin.html',
})
const w = dom.window
for (const k of [
  'window',
  'document',
  'Event',
  'HTMLElement',
  'HTMLInputElement',
  'FormData',
  'localStorage',
  'sessionStorage',
  'MutationObserver',
  'location',
  'history',
  'File',
  'MouseEvent',
  'Node',
  'navigator',
]) {
  Object.defineProperty(globalThis, k, { configurable: true, value: w[k] })
}
w.scrollTo = () => {}
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { createElement: h, act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { renderToStaticMarkup } = await import('react-dom/server')
const { default: Admin } = await import('../src/features/admin/Admin.tsx')
const { Checkout } = await import('../src/features/cart/Checkout.tsx')
const { Workspace } = await import('../src/features/records/Workspace.tsx')
const { directory } = await import('../src/features/records/directory.ts')
const { enter, activeUser } = await import('../src/features/account/profiles.ts')
const { storefrontRequest } = await import('../src/features/cart/submit.ts')
const { orders } = await import('../src/features/orders/fulfillment.ts')
const { Partner } = await import('../src/features/partners/Network.tsx')
const { MemberTools } = await import('../src/features/account/MemberTools.tsx')
const { Inbox } = await import('../src/features/engagement/Engagement.tsx')
const { Help } = await import('../src/features/storefront/Help.tsx')
const { balances } = await import('../src/features/inventory/stock.ts')
const el = document.querySelector('#root')
let root
const render = async (view) => act(async () => root.render(view))
beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/admin.html')
  w.BimContent = {
    brand: 'Test',
    products: [
      {
        name: ['Tea', 'තේ', 'தேநீர்'],
        desc: ['Tea'],
        price: 500,
        img: 'media/1.jpeg',
        size: '100 g',
        cat: 0,
      },
    ],
    club: { lots: [{ code: 'BK-01', status: 'sample' }], recipes: [] },
    categories: [['Tea']],
    campaigns: [],
    flashSales: [],
  }
  root = createRoot(el)
})
afterEach(async () => {
  await act(async () => root.unmount())
})
after(() => w.close())
const button = (text) => [...el.querySelectorAll('button')].find((b) => b.textContent.includes(text))
async function click(text) {
  const b = button(text)
  assert.ok(b && !b.disabled, 'Missing enabled control ' + text)
  await act(async () => b.click())
}
async function input(selector, value) {
  const field = el.querySelector(selector)
  assert.ok(field, selector)
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set
  await act(async () => {
    setter.call(field, value)
    field.dispatchEvent(new w.Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  })
}
test('all 310 workspaces render their own title, workflow and add-entry control', () => {
  for (const s of directory) {
    history.replaceState(null, '', '#records?module=' + s.id)
    const html = renderToStaticMarkup(h(Workspace))
    assert(html.includes(s.id) && html.includes('Add entry') && html.includes('Open related tools'), s.key)
  }
})
test('every admin landing page renders using the same shop content', () => {
  const links = Array.from(
    new JSDOM(renderToStaticMarkup(h(Admin))).window.document.querySelectorAll('nav a[href^="#"]'),
    (a) => a.getAttribute('href'),
  )
  assert(links.length >= 14)
  for (const hash of links) {
    history.replaceState(null, '', hash)
    const html = renderToStaticMarkup(h(Admin))
    assert(html.includes('<h1>') && html.includes('aria-current="page"'), hash)
  }
})
test('member panels work in each locale and appear only for a signed-in profile', () => {
  const props = { open: () => {}, price: () => 500, qr: () => '', currency: String, apply: () => {} }
  for (const page of [Partner, Inbox, MemberTools])
    assert.equal(renderToStaticMarkup(h(page, { ...props, lang: 0 })), '')
  enter('demo@example.test', 'Shopper', 'Local')
  for (const lang of [0, 1, 2])
    for (const page of [Partner, Inbox, MemberTools, Help]) {
      const html = renderToStaticMarkup(h(page, { ...props, lang }))
      assert(html.includes('partnerHub') && !html.includes('undefined'))
    }
})
test('checkout → manual payment queue → approval → dispatch → inventory', async () => {
  enter('demo@example.test', 'Buyer', 'Local')
  await render(
    h(Checkout, {
      lang: 0,
      addresses: ['Test Lane'],
      slots: ['Morning'],
      earliest: '2099-01-01',
      zone: 'Demo',
      total: 500,
      fee: 50,
      delivery: true,
      currency: String,
      submit: async (v) => {
        assert.equal(v.address, 'Test Lane')
        assert.equal(v.payment.method, 'Transfer')
        storefrontRequest('data', {
          kind: 'orders',
          revision: 0,
          value: [
            {
              id: 'BK-UI1',
              amount: 500 + v.fee,
              stage: 0,
              items: { 0: 1 },
              payment: v.payment,
              delivery: { date: v.date, address: v.address },
            },
          ],
        })
        return true
      },
    }),
  )
  await input('#pay', 'bank')
  await click('Place demo order')
  assert.equal(orders(activeUser()).length, 1)
  history.replaceState(null, '', '#orders')
  await render(h(Admin))
  assert(el.textContent.includes('BK-UI1'))
  await click('Approve payment')
  await click('Dispatch')
  assert.equal(orders(activeUser())[0].stage, 2)
  assert.deepEqual(balances(1), [39])
})
test('a declined simulation keeps the form available for retry', async () => {
  let attempts = 0
  await render(
    h(Checkout, {
      lang: 0,
      addresses: ['Test Lane'],
      slots: [],
      earliest: '2099-01-01',
      zone: 'Test',
      total: 500,
      fee: 0,
      delivery: true,
      currency: String,
      submit: async () => {
        attempts++
        return true
      },
    }),
  )
  await act(async () => el.querySelector('details input').click())
  await click('Place demo order')
  assert.equal(attempts, 0)
  assert.match(el.querySelector('[role=alert]').textContent, /declined/)
  await click('Place demo order')
  assert.equal(attempts, 1)
})
test('POS opens, holds and resumes a bill, records cash and issues a receipt', async () => {
  history.replaceState(null, '', '#pos')
  await render(h(Admin))
  await click('Open shift')
  await click('Tea')
  await click('Hold')
  await click('Resume 1')
  await input('.split .panel label:last-of-type input', '600')
  await click('Complete sale')
  assert.match(el.textContent, /Change Rs. 100/)
  assert.equal(balances(1)[0], 39)
})
test('email registration rejects an incorrect demo OTP and activates the selected profile only on success', async () => {
  const { SignIn } = await import('../src/features/account/SignIn.tsx')
  let called = 0
  await render(
    h(SignIn, {
      title: 'Sign in',
      reason: 'Checkout',
      lang: 0,
      complete: async () => {
        called++
      },
      cancel() {},
    }),
  )
  await click('Create account')
  await input('.aForm input:not([type])', 'Dana')
  await input('.aForm input[type=email]', 'dana@example.test')
  await click('Continue')
  await input('.aForm input', '000000')
  await click('Continue')
  assert.equal(called, 0)
  assert.equal(activeUser(), undefined)
  await input('.aForm input', '246810')
  await click('Continue')
  assert.equal(called, 1)
  assert.equal(activeUser().name, 'Dana')
})
test('checkout follows pickup settings and the selected option changes the submitted delivery fee', async () => {
  let last
  const props = {
    addresses: ['Demo address'],
    lang: 0,
    delivery: true,
    allowPickup: false,
    fee: 250,
    zone: 'HQ',
    slots: [],
    earliest: '2099-01-01',
    total: 600,
    currency: String,
    submit: async (v) => {
      last = v
      return true
    },
  }
  await render(h(Checkout, props))
  assert(!el.querySelector('option[value=collect]'))
  await click('Place demo order')
  assert.equal(last.fee, 250)
  await render(h(Checkout, { ...props, allowPickup: true }))
  await input('.ccStack select:not(#pay)', 'collect')
  await click('Place demo order')
  assert.equal(last.address, 'HQ')
  assert.equal(last.fee, 0)
})
test('customer display updates the basket and excludes cashier, member and drawer details', async () => {
  const { CustomerDisplay } = await import('../src/features/pos/CustomerDisplay.tsx')
  const { open, close } = await import('../src/features/pos/register.ts')
  const { save } = await import('../src/shared/storage.ts')
  const id = open('HQ', 'T1', 'Private alias', 13579)
  await render(h(CustomerDisplay, { id }))
  await act(async () => save('basket.' + id, { 0: 2 }))
  assert.match(el.textContent, /1,000/)
  assert.doesNotMatch(el.textContent, /Private alias|13,579|13579/)
  await act(async () => {
    save('basket.' + id, {})
    close(id, 13579)
  })
  assert.match(el.textContent, /counter is closed/)
})
test('workspace search displays the matching result and allows entry without a second selection', async () => {
  history.replaceState(null, '', '#records')
  await render(h(Admin))
  await input('[aria-label="Find module"]', 'UX-05-001')
  assert.match(el.querySelector('.records section').textContent, /UX-05-001/)
  await click('Add entry')
  assert.match(el.textContent, /New entry/)
})
test('partner application buttons and role titles are localized in all customer languages', async () => {
  enter('buyer@example.test', 'Buyer', 'Local')
  for (const [lang, word] of ['Marketing agent', 'අලෙවි නියෝජිත', 'விற்பனை முகவர்'].entries()) {
    let index = -1
    await render(
      h(Partner, {
        lang,
        apply: (v) => {
          index = v
        },
        qr: () => '',
      }),
    )
    assert(el.textContent.includes(word))
    await act(async () => el.querySelector('.partnerHub button').click())
    assert.equal(index, 0)
  }
})

test('agent and outlet workspaces follow approval, owner and suspension', async () => {
  const { shop } = await import('../src/features/account/profiles.ts')
  const { review } = await import('../src/features/partners/network.ts')
  const panel = () => renderToStaticMarkup(h(Partner, { lang: 0, apply() {}, qr: () => '' }))
  for (const role of [0, 1]) {
    const address = 'partner' + role + '@example.test'
    enter(address, 'Partner', 'Local')
    shop('data', { kind: 'applications', value: [{ role, city: 0 }], revision: 0 })
    const ref = activeUser().ref
    const heading = role ? /Inventory and staff/ : /Agent workspace/
    assert.doesNotMatch(panel(), heading)
    review(ref, 0, 'Approved')
    assert.match(panel(), heading)
    enter('other@example.test', 'Other', 'Local')
    assert.doesNotMatch(panel(), heading)
    enter(address, 'Partner', 'Local')
    assert.match(panel(), heading)
    review(ref, 0, 'Suspended')
    assert.doesNotMatch(panel(), heading)
  }
})

test('simulated reset needs its own code and a fresh sign-in without collecting passwords', async () => {
  const { SignIn } = await import('../src/features/account/SignIn.tsx')
  let calls = 0
  await render(h(SignIn, {
    title: 'Recovery', reason: 'Demo', lang: 0, complete: async () => { calls++ }, cancel() {},
  }))
  await click('Forgot password?')
  await input('.aForm input[type=email]', 'recover@example.test')
  await click('Continue')
  await input('.aForm input', '123456')
  await click('Continue')
  assert.match(el.querySelector('[role=alert]').textContent, /Check/)
  await input('.aForm input', '246810')
  await click('Continue')
  assert.match(el.textContent, /Reset simulated/)
  assert.equal(el.querySelector('input'), null)
  assert.equal(activeUser(), undefined)
  await click('Continue')
  assert.equal(el.querySelector('input[type=email]').value, 'recover@example.test')
  await click('Continue')
  assert.equal(el.querySelector('input').value, '')
  await input('.aForm input', '246810')
  await click('Continue')
  assert.equal(calls, 1)
  assert.equal(activeUser().email, 'recover@example.test')
})
