import { N, b, tr, $, logo, all, esc, wish, t, demo } from './start'
import { tourEnabled } from './sections'
import { reserveLabel } from '../home/reserve'
import { site, ClubData } from './core'
import { trioName } from '../gifting/trio'
import { giftEntry } from '../gifting/hamper'
import { Club } from '../explore/club'
function footer() {
  const n = N()
  const explore = [
    tourEnabled() ? b(reserveLabel(), 'toTaste(0)') : '',
    site.club.kitchen ? b(tr(ClubData.labels.kitchen), "Club.open('kitchen')") : '',
    site.trio ? b(trioName(), 'builder()') : '',
    site.club.passport ? b(tr(ClubData.labels.passport), "Club.open('passport')") : '',
  ].join('')
  $('foot').innerHTML = `<div class="wrap">
  <div class="columns">
   ${logo}
   <div class="footerShop"><h3>${n[1]}</h3>${b(all(), 'shop()')}${giftEntry()}${b(n[5], 'searchBox()')}${b(n[7], 'cart()')}</div>
   <div><h3>${esc(site.brand)}</h3>${b(n[2], 'movie()')}${b(n[3], 'outlets()')}${b(n[4], 'partners()')}${b(n[6], 'account()')}${b(wish(), 'saved()')}${b(t('Help & FAQs', 'සහාය සහ ප්‍රශ්න', 'உதவி மற்றும் கேள்விகள்'), 'shopHelp()')}</div>
   ${explore ? '<div class="footerExplore"><h3>' + Club.name() + '</h3>' + explore + '</div>' : ''}
  </div>
  <div class="row"><span>© ${new Date().getFullYear()} ${esc(site.brand)}</span><span>${demo()}</span></div>
 </div>`
}
export { footer }
