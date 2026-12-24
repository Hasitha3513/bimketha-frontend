declare const ClubData: { themes: Record<string, unknown> }
type SeasonRow = { type: string; year?: string; start: string; end: string }

// Calendar dates refer to the shop in Sri Lanka, regardless of the visitor's timezone.
const SeasonCalendar = (() => {
  const offset = 330 * 60000,
    msDay = 86400000
  const today = (now = Date.now()) => new Date(now + offset).toISOString().slice(0, 10)
  const untilMidnight = (now: number) => msDay - ((now + offset) % msDay)
  const validDate = (v: unknown): v is string =>
    typeof v === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v
  const moving = (type: string) => type === 'lantern' || type === 'light'
  // Central Bank of Sri Lanka, Bank Holidays 2026 and 2027. A moving festival
  // is never extrapolated from a previous year's month and day.
  const published = [
    ['lantern', '2026', '05-01', '05-02'],
    ['light', '2026', '11-08', '11-08'],
    ['lantern', '2027', '05-19', '05-20'],
    ['light', '2027', '10-28', '10-28'],
  ]
  const dated = () => published.map(([type, year, start, end]) => ({ type, year, start, end }))
  const defaults = () => [
    { type: 'rose', start: '02-08', end: '02-14', year: '' },
    { type: 'newyear', start: '04-01', end: '04-16', year: '' },
    { type: 'rain', start: '06-01', end: '06-30', year: '' },
    { type: 'festive', start: '12-15', end: '12-31', year: '' },
    ...dated(),
  ]
  const upgrade = (legacy: SeasonRow[] | undefined) => {
    if (!Array.isArray(legacy)) return defaults()
    const rows = legacy.map((r) => ({ ...r, year: String(r.year || (moving(r.type) ? '2026' : '')) }))
    // Existing custom dates win. Once migrated, removed rows stay removed.
    if (rows.length)
      for (const event of dated())
        if (!rows.some((r) => r.type === event.type && r.year === event.year)) rows.push(event)
    return rows
  }
  function bounds(row: SeasonRow, year: number) {
    const start = year + '-' + row.start,
      end = year + Number(row.end < row.start) + '-' + row.end
    return validDate(start) && validDate(end) ? { start, end } : null
  }
  function valid(r: SeasonRow) {
    if (!r || !Object.hasOwn(ClubData.themes, r.type)) return false
    if (r.year) return /^\d{4}$/.test(r.year) && !!bounds(r, Number(r.year))
    return !moving(r.type) && !!bounds(r, 2000)
  }
  // A dated event overrides an annual campaign. Within either group the first
  // matching row wins, including an explicit Ceylon garden (no effect) period.
  function resolve(rows: SeasonRow[], date: string) {
    if (!validDate(date)) return null
    const nowYear = Number(date.slice(0, 4))
    let annual = null
    for (const [index, row] of rows.entries()) {
      if (!valid(row)) continue
      for (const year of row.year ? [Number(row.year)] : [nowYear, nowYear - 1]) {
        const range = bounds(row, year)
        if (!range || date < range.start || date > range.end) continue
        const result = { type: row.type, index, ...range }
        if (row.year) return result
        annual ??= result
      }
    }
    return annual
  }
  function example(row: SeasonRow, date: string) {
    if (!valid(row)) return ''
    if (row.year) return row.year + '-' + row.start
    const y = Number(date.slice(0, 4))
    for (let i = y - 1; i <= y + 8; i++) {
      const range = bounds(row, i)
      if (range && range.end >= date) return range.start
    }
    return ''
  }
  const format = (date: string, lang = 0) =>
    new Date(date + 'T12:00:00Z').toLocaleDateString(['en-GB', 'si-LK', 'ta-LK'][lang], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Colombo',
    })
  return { today, untilMidnight, validDate, defaults, upgrade, valid, moving, resolve, example, format }
})()
