import { fragment } from '../../shared/markup'
import { N, b, tr, $, all, wish, t, demo } from './start'
import { StoreLogo } from './StoreLogo'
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
  window.BimViews.section(
    $('foot'),
    <div className="wrap">
      <div className="columns">
        <StoreLogo />
        <div className="footerShop">
          <h3>{fragment(n[1])}</h3>
          <button data-shop-click="shop()">{all()}</button>
          {fragment(giftEntry())}
          <button data-shop-click="searchBox()">{n[5]}</button>
          <button data-shop-click="cart()">{n[7]}</button>
        </div>
        <div>
          <h3>{site.brand}</h3>
          <button data-shop-click="movie()">{fragment(n[2])}</button>
          <button data-shop-click="outlets()">{n[3]}</button>
          <button data-shop-click="partners()">{n[4]}</button>
          <button data-shop-click="account()">{n[6]}</button>
          <button data-shop-click="saved()">{wish()}</button>
          <button data-shop-click="shopHelp()">
            {t('Help & FAQs', 'සහාය සහ ප්‍රශ්න', 'உதவி மற்றும் கேள்விகள்')}
          </button>
        </div>
        {explore && (
          <div className="footerExplore">
            <h3>{fragment(Club.name())}</h3>
            {fragment(explore)}
          </div>
        )}
      </div>
      <div className="row">
        <span>
          © {new Date().getFullYear()} {site.brand}
        </span>
        <span>{demo()}</span>
      </div>
    </div>,
  )
}
export { footer }
