import { SeasonCalendar, SiteModel, site } from '../storefront/core'
import { isPreview } from '../storefront/sections'
import { params, paused, get, $, lang, dlg, tr, set, shut } from '../storefront/start'
import {
  F,
  c,
  exploreClubState,
  activeSeason,
  seasonTimer,
  openBox,
  L,
  D,
  s,
  action,
} from '../explore/club'
import { SeasonArt } from './season-art'
const zone = SeasonCalendar
const clockOffset = Number.isFinite(SiteModel.live.serverTime) ? SiteModel.live.serverTime - Date.now() : 0
const now = () => Date.now() + clockOffset
// Only the isolated editor iframe can see a simulated date.
const previewDate = () =>
  isPreview && zone.validDate(params.get('seasonDate')) ? params.get('seasonDate') : ''
const dateHere = () => previewDate() || zone.today(now())
const current = () => (F('seasons') ? zone.resolve(c.calendar, dateHere()) : null)
const motionOK = () =>
  site.motion && c.previewMotion && !paused && !matchMedia('(prefers-reduced-motion: reduce)').matches
const effects = () => motionOK() && (isPreview || get('seasonEffects', true))
function decorate() {
  const host = $('landing') || $('hero')
  exploreClubState.activeSeason = current()?.type || 'classic'
  document.body.dataset.season = activeSeason
  host?.querySelectorAll('.bkWeather').forEach((x) => x.remove())
  const eye = document.querySelector<HTMLElement>('.rtitle .rkicker span')
  if (eye && JSON.stringify(site.eyebrow) === JSON.stringify(SiteModel.base().eyebrow)) {
    eye.textContent = SeasonArt.copy[activeSeason]?.[lang] || site.eyebrow[lang] || site.eyebrow[0]
  }
  if (activeSeason === 'classic') {
    document.body.style.removeProperty('--festival')
    return
  }
  document.body.style.setProperty('--festival', SeasonArt.palette[activeSeason])
  if (host && effects()) host.insertAdjacentHTML('beforeend', SeasonArt.markup(activeSeason, c.motion))
}
function watchDate() {
  clearTimeout(seasonTimer)
  if (!F('seasons') || previewDate()) return
  const tick = () => {
    const dialog = !!$('seasonNow') && dlg.open
    decorate()
    if (dialog) seasons()
    watchDate()
  }
  exploreClubState.seasonTimer = setTimeout(tick, zone.untilMidnight(now()) + 25)
}
function seasons() {
  const event = current(),
    key = event?.type || 'classic',
    date = (d: string) => zone.format(d, lang)
  const range = event
    ? date(event.start) + (event.start === event.end ? '' : ' – ' + date(event.end))
    : date(dateHere())
  const visible = effects(),
    on = isPreview || get('seasonEffects', true)
  openBox(
    L('seasons'),
    `<div id="seasonNow" class="seasonView">
   <b>${tr(D.themes[key])}</b><span>${range}</span>${visible ? SeasonArt.markup(key, c.motion) : ''}</div>
   <p>${s('The theme changes automatically at midnight in Sri Lanka.', 'ශ්‍රී ලංකාවේ දිනය වෙනස් වන විට තේමාව ස්වයංක්‍රීයව මාරු වේ.', 'இலங்கை நேரப்படி நள்ளிரவில் தோற்றம் தானாக மாறும்.')}</p>
   ${!isPreview && c.previewMotion && site.motion ? `<button class="seasonToggle" role="switch" aria-checked="${on}" data-shop-click="Club.effectsToggle(this)">${s('Seasonal animations', 'උත්සව සජීවීකරණ', 'பருவ அசைவூட்டங்கள்')}<span class="cuSwitch"></span></button>` : ''}
   ${on && c.previewMotion && site.motion && !motionOK() ? '<small>' + s('Motion is paused by your display preferences.', 'ඔබේ තිර මනාප අනුව චලන නවතා ඇත.', 'உங்கள் திரை விருப்பங்களின்படி அசைவுகள் இடைநிறுத்தப்பட்டுள்ளன.') + '</small>' : ''}
   ${action(s('View homepage', 'මුල් පිටුව බලන්න', 'முகப்பைப் பார்'), 'seasonHome()', 'primary')}`,
  )
}
function effectsToggle() {
  if (isPreview) return
  set('seasonEffects', !get('seasonEffects', true))
  decorate()
  seasons()
  dlg.querySelector<HTMLElement>('.seasonToggle')?.focus({ preventScroll: true })
}
function seasonHome() {
  shut()
  window.scrollTo({ top: 0, behavior: paused ? 'instant' : 'smooth' })
}
function syncSeason() {
  if (!F('seasons')) return
  if (
    activeSeason !== (current()?.type || 'classic') ||
    !!document.querySelector<HTMLElement>('#hero .bkWeather') !== (effects() && activeSeason !== 'classic')
  )
    decorate()
  if ($('seasonNow') && dlg.open) seasons()
  watchDate()
}

export { seasons, decorate, watchDate, syncSeason, effectsToggle, seasonHome }
