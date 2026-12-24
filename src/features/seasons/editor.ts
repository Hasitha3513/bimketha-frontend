import { SiteModel, ClubData, SeasonCalendar } from '../storefront/core'
import {
  live,
  draft,
  E,
  hint,
  $id,
  fields,
  pair,
  select,
  input,
  btn,
  check,
  title,
} from '../website-editor/studio'
const themeOpts = Object.entries(ClubData.themes).map(([k, n]) => [k, n[0]])
const seasonClock = Number.isFinite(SiteModel.live.serverTime) ? SiteModel.live.serverTime - Date.now() : 0
const localDay = () => SeasonCalendar.today(Date.now() + seasonClock)
let testDate = ''
function dateBadge() {
  const f = draft.club,
    date = testDate || localDay()
  const match = f.seasons ? SeasonCalendar.resolve(f.calendar, date) : null
  return (
    E(!f.seasons ? 'Disabled' : ClubData.themes[match?.type || 'classic'][0]) +
    ' · ' +
    SeasonCalendar.format(date)
  )
}
function missingDates() {
  const year = Number((testDate || localDay()).slice(0, 4))
  const missing = ['lantern', 'light'].filter(
    (k) =>
      !draft.club.calendar.some((r) => r.type === k && Number(r.year) === year && SeasonCalendar.valid(r)),
  )
  return missing.length
    ? hint('No ' + missing.map((k) => ClubData.themes[k][0]).join(' or ') + ' dates for ' + year + '.')
    : ''
}
function updateCalendar() {
  const f = draft.club,
    match = f.seasons ? SeasonCalendar.resolve(f.calendar, testDate || localDay()) : null
  $id('bkMatch').textContent = dateBadge()
  $id('bkMissing').innerHTML = missingDates()
  for (const row of fields.querySelectorAll<HTMLElement>('[data-calendar-index]')) {
    const i = Number(row.dataset.calendarIndex)
    row.classList.toggle('bkSelected', match?.index === i)
    row.querySelector<HTMLElement>('.bkInvalidDate')!.hidden = SeasonCalendar.valid(f.calendar[i])
  }
}
function seasonControls(f: typeof draft.club) {
  const year = Number(localDay().slice(0, 4))
  const today = testDate || localDay()
  const match = f.seasons ? SeasonCalendar.resolve(f.calendar, today) : null
  const years = Array.from({ length: 13 }, (_, i) => String(year + i - 1))
  const event = (r: (typeof draft.club.calendar)[number], i: number) => {
    const path = 'club.calendar.' + i + '.',
      moving = SeasonCalendar.moving(r.type)
    const options = [...new Set([...years, r.year])]
      .filter(Boolean)
      .sort()
      .map((x) => [x, x])
    if (!moving) options.unshift(['', 'Every year'])
    const valid = SeasonCalendar.valid(r)
    return (
      '<div data-calendar-index="' +
      i +
      '" class="fCal bkEvent' +
      (match?.index === i ? ' bkSelected' : '') +
      '">' +
      pair(select('Theme', path + 'type', themeOpts), select('Year', path + 'year', options)) +
      pair(
        input('Start · MM-DD', path + 'start', 'text', 5, 'placeholder="MM-DD"'),
        input('End · MM-DD', path + 'end', 'text', 5, 'placeholder="MM-DD"'),
      ) +
      '<div class="bkInvalidDate" ' +
      (valid ? 'hidden' : '') +
      '>' +
      hint('Enter valid month and day values.') +
      '</div>' +
      '<div class="bkDateButtons">' +
      btn('Preview date', 'seasonTest:' + i) +
      btn('Remove', 'seasonDel:' + i, 'danger') +
      '</div></div>'
    )
  }
  const active = f.calendar
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      const next = (r: (typeof draft.club.calendar)[number]) =>
        SeasonCalendar.example(r, localDay()) || '9999-12-31'
      const first = next(a.r),
        second = next(b.r)
      const expired = (r: (typeof draft.club.calendar)[number]) =>
        r.year && Number(r.year) + Number(r.start > r.end) + '-' + r.end < localDay() ? 1 : 0
      return expired(a.r) - expired(b.r) || first.localeCompare(second)
    })
  return (
    '<div class="bkDatePreview"><b id="bkMatch">' +
    dateBadge() +
    '</b>' +
    '<label class="cField"><span>Preview date · Sri Lanka</span><input type="date" data-switch="seasonDate" value="' +
    E(today) +
    '"></label>' +
    '<div class="bkDateButtons">' +
    btn('Today', 'seasonToday') +
    btn('View preview', 'featureTest') +
    '</div>' +
    hint('This date only changes the preview. The shop follows the Sri Lanka calendar automatically.') +
    '</div>' +
    check('Seasonal animation', 'club.previewMotion') +
    select('Motion speed', 'club.motion', [
      [0.6, 'Gentle'],
      [1, 'Natural'],
      [1.5, 'Fast'],
    ]) +
    title('Theme calendar') +
    hint(
      'Both dates are included. Use 12-28 to 01-02 to cross New Year. Dated events take priority over annual themes. Only one animation plays at a time.',
    ) +
    hint(
      'Vesak and Deepavali need separate dates each year. The default calendar includes 2026 and 2027.',
    ) +
    '<div id="bkMissing">' +
    missingDates() +
    '</div>' +
    btn('+ Add season', 'seasonAdd', 'cAdd') +
    active.map(({ r, i }) => event(r, i)).join('')
  )
}

const seasonsEditorState = {
  get testDate() {
    return testDate
  },
  set testDate(v: typeof testDate) {
    testDate = v
  },
}

export { testDate, seasonsEditorState, localDay, updateCalendar, seasonControls, seasonClock }
