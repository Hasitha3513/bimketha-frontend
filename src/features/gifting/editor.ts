import { trn, check, title, pair, num, hint, imagePick, Lang } from '../website-editor/studio'
function giftCopy() {
  return trn('Gift banner heading', 'giftTitle') + trn('Gift introduction', 'giftBody', 270)
}
function giftTab() {
  return (
    check('Allow gift orders', 'gifts') +
    title('Demo fees · LKR') +
    pair(num('Gift pack', 'giftpack'), num('Hamper', 'hamper')) +
    num('Delivery', 'delivery') +
    hint('Fees apply to new gift orders. Published orders retain their recorded amounts.') +
    imagePick('Gift pack', 'packPhoto') +
    imagePick('Hamper & banner', 'basketPhoto') +
    Lang() +
    giftCopy()
  )
}

export { giftTab, giftCopy }
