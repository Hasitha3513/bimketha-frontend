import { Club } from '../explore/club'
import { builder, buyTrio, chooseForTrio } from '../gifting/trio'
import { soundscape, toTaste } from '../home/reserve'
import {
  gChange,
  gClear,
  gExample,
  gJumpSummary,
  gOrder,
  gPick,
  gPlace,
  gProceed,
  gProductList,
  gSummary,
  giftStep,
  openGift,
  toggleTheme,
} from '../gifting/hamper'
import { Flash } from '../promotions/flash'
import { available, claimOffer, offerShow, storeGo } from '../storefront/sections'
import { Member } from '../account/membership'
import { Account } from '../account/security'
import { Customer, customerInbox, memberTools } from '../account/customer'
import { $, N, account, home, menu, shopHelp, shut, switchLang, toast, toggle } from '../storefront/start'
import { shop } from '../catalog/actions'
import { detail, saved, searchBox } from '../catalog/details'
import { add, cart, checkout } from '../cart/checkout'
import { applyFor, outlets, partnerWorkspace, partners, submitPartner } from '../partners/enrol'
import { manualScene, movie } from '../home/story'
// Only actions referenced by the shop's original interactive templates are public.
export function bindActions() {
  Object.assign(window, {
    Club,
    $,
    Account,
    Customer,
    Flash,
    Member,
    N,
    account,
    add,
    applyFor,
    available,
    builder,
    buyTrio,
    cart,
    checkout,
    chooseForTrio,
    claimOffer,
    customerInbox,
    detail,
    gChange,
    gClear,
    gExample,
    gJumpSummary,
    gPick,
    gPlace,
    gProceed,
    gProductList,
    gSummary,
    giftStep,
    home,
    manualScene,
    memberTools,
    menu,
    movie,
    offerShow,
    openGift,
    outlets,
    partnerWorkspace,
    partners,
    saved,
    searchBox,
    shop,
    shopHelp,
    shut,
    soundscape,
    storeGo,
    submitPartner,
    switchLang,
    toTaste,
    toast,
    toggle,
    toggleTheme,
  })
  Object.defineProperty(window, 'gOrder', { configurable: true, get: () => gOrder })
}
