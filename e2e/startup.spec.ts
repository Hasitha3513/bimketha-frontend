import {test,expect} from '@playwright/test'

test('localized heading fits the final dock and loading does not duplicate actions',async ({page})=>{
  await page.setViewportSize({width:412,height:823})
  let release!:()=>void
  const gate = new Promise<void>(resolve=>{release=resolve})
  await page.route('**/assets/start-*.js',async route=>{
    await gate
    await route.continue()
  })
  try {
    await page.goto('/ta/',{waitUntil:'commit'})
    const heading=page.locator('#firstPaint h1')
    await expect(heading).toHaveText('இலங்கையின் சுவைகள்')
    await page.evaluate(()=>document.fonts.ready)
    const before=await heading.boundingBox()
    release()
    const final=page.locator('#shopHeading')
    await expect(final).toHaveText('இலங்கையின் சுவைகள்')
    await expect(page.locator('h1')).toHaveCount(1)
    await page.evaluate(()=>document.fonts.ready)
    const after=await final.boundingBox()
    expect(Math.abs(after!.y-before!.y)).toBeLessThan(3)
    expect(Math.abs(after!.height-before!.height)).toBeLessThan(3)
    await page.locator('#products .smallbag').first().click()
    await expect(page.locator('#count')).toHaveText('1')
    await page.reload()
    await expect(page.locator('#count')).toHaveText('1')
  } finally {release()}
})

test('published title and uploaded media win before the first interactive frame',async ({page})=>{
  await page.goto('/admin?studio=home')
  await page.locator('[data-path="title.0"]').fill('Island test')
  await page.locator('[data-upload="art"]').setInputFiles('public/media/compare/tea-op1.webp')
  await expect(page.locator('[data-path="art"]')).toHaveValue(/^\/bk-image\//)
  await page.locator('[data-act=publish]').click()
  await page.locator('#cConfirm').click()
  await expect(page.locator('#cNotice')).toContainText('Saved version')
  await page.addInitScript(()=>{
    const observe=new MutationObserver(()=>{
      if (document.getElementById('firstPaint')) document.documentElement.dataset.stale='yes'
    })
    observe.observe(document,{childList:true,subtree:true})
  })
  await page.goto('/')
  await expect(page.locator('#shopHeading')).toContainText('Island test')
  await expect(page.locator('.rstill img').first()).toHaveAttribute('src',/^blob:/)
  await expect(page.locator('html')).not.toHaveAttribute('data-stale','yes')
})

test('a storage failure still allows first-use shopping and composing search text',async ({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(indexedDB,'open',{value:()=>{throw new DOMException('Unavailable','SecurityError')}})
  })
  await page.goto('/category/cinnamon/')
  await expect(page.locator('#filters .active')).toHaveText('Cinnamon')
  await expect(page.locator('#header')).toHaveClass(/pinned/)
  await page.locator('footer [data-shop-click="searchBox()"]').press('Enter')
  const input=page.locator('#q')
  await input.fill('காப்பி')
  await input.dispatchEvent('compositionstart')
  await input.dispatchEvent('keydown',{key:'Escape',isComposing:true,bubbles:true,cancelable:true})
  await expect(input).toBeFocused()
  await expect(page.locator('#hits')).toContainText('Ceylon Coffee')
  await input.dispatchEvent('compositionend')
  await input.press('Escape')
  await expect(page.locator('#panel')).toBeHidden()
  expect(page.url()).not.toContain('?')
})


test('slow media storage keeps the saved language and first available actions',async ({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('bimketha.browser.lang','1')
    const request = {error:new DOMException('Storage unavailable'),onerror:()=>{}}
    Object.defineProperty(indexedDB,'open',{value:()=>{
      document.documentElement.dataset.waiting='yes'
      window.addEventListener('release-media',()=>request.onerror(),{once:true})
      return request
    }})
  })
  await page.goto('/',{waitUntil:'commit'})
  await expect(page.locator('html')).toHaveAttribute('data-waiting','yes')
  await expect(page.locator('#firstPaint')).toHaveCount(0)
  await page.evaluate(()=>window.dispatchEvent(new Event('release-media')))
  await expect(page.locator('html')).toHaveAttribute('lang','si')
  await expect(page.locator('#shopHeading')).toHaveText('ලක්දිව රස අසිරිය')
  await page.locator('#products .name').first().click()
  await page.locator('#productView .primary').click()
  await expect(page.locator('#bagView .quantity span')).toHaveText('1')
})

test('shop bootstrap reads a published release once before creating the site model',async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.getItem
    let reads=0
    Storage.prototype.getItem=function(key){
      if(key==='bimketha.web.1.releases' && !document.getElementById('published')){
        document.documentElement.dataset.releaseReads=String(++reads)
      }
      return original.call(this,key)
    }
  })
  await page.goto('/category/tea/')
  await expect(page.locator('#filters .active')).toHaveText('Tea')
  await expect(page.locator('html')).toHaveAttribute('data-release-reads','1')
})
