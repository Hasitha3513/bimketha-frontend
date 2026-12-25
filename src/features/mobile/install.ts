import { openBox, L, s, installEvent, action, c, link, exploreClubState } from '../explore/club'
import { esc } from '../storefront/start'
import { site } from '../storefront/core'
function mobile() {
  openBox(
    L('mobile'),
    `<div class="ccAppIcon"><img src="media/app192.png?v=bimketha" alt=""><strong>${esc(site.brand)}</strong></div>
  <p>${s('Add the shop to your home screen. In Safari, open Share and choose Add to Home Screen. In Chrome, open the menu and choose Install app when available.', 'දුරකථනයේ මුල් තිරයට එක් කරන්න. Safari හි Share සහ Add to Home Screen හෝ Chrome හි තිබේ නම් Install app තෝරන්න.', 'Safari பகிர்வு பட்டியில் Add to Home Screen அல்லது Chrome பட்டியில் Install app கிடைத்தால் தேர்ந்தெடுக்கவும்.')}</p>
  ${installEvent ? action(s('Install app', 'ස්ථාපනය කරන්න', 'நிறுவு'), 'installApp()', 'primary') : ''}
  ${c.offline ? `<a class="ccBtn" href="/offline.html">${s('Open offline catalog', 'අන්තර්ජාලය නැතිව බලන ලැයිස්තුව', 'இணையமற்ற பட்டியல்')}</a>` : ''}
  <div class="ccRow">${link('passport')}${link('plans')}${link('delivery')}</div>`,
  )
}
async function installApp() {
  if (installEvent) {
    await installEvent.prompt()
    exploreClubState.installEvent = null
    mobile()
  }
}

export { mobile, installApp }
