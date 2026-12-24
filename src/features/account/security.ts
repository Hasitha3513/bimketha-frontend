import type { Profile } from '../storefront/model'
import { t, b, lang, esc, show, dlg, toast } from '../storefront/start'
import { Customer } from './customer'
import { Member } from './membership'
import { isPreview } from '../storefront/sections'
import { BK } from '../storefront/core'
import { Club } from '../explore/club'
const Account = (() => {
  const s = (...a: string[]) => t(...a)
  const titles = (): Record<string, string> => ({
    profile: s('My profile', 'මගේ විස්තර', 'என் விவரம்'),
    security: s('Two-step verification', 'දෙපියවර සත්‍යාපනය', 'இரு படி சரிபார்ப்பு'),
    devices: s('My devices', 'මගේ උපාංග', 'என் சாதனங்கள்'),
  })
  const act = (name: string, text: string, cls = 'ccBtn') => b(text, "Account.open('" + name + "')", cls)

  const fmt = (n: number) =>
    n
      ? new Date(n).toLocaleString(['en-GB', 'si-LK', 'ta-LK'][lang], {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : '—'
  const cancel = () => act('security', s('Cancel', 'අවලංගු කරන්න', 'ரத்து செய்'))
  const busy = () => s('Loading…', 'පූරණය වෙමින්…', 'ஏற்றுகிறது…')
  const field = (label: string, name?: string, value = '', extra = '') =>
    `<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`
  const draw = (kind: string, body: string) => {
    show(
      kind === 'security'
        ? s('Security & devices', 'ආරක්ෂාව සහ උපාංග', 'பாதுகாப்பும் சாதனங்களும்')
        : titles()[kind],
      '<div class="aPeople">' + body + '<p class="mError" role="alert" hidden></p></div>',
      'aAccount',
    )
    Customer.back()
  }
  function warn(reason: unknown) {
    const e = reason as Error
    const out = dlg.querySelector<HTMLElement>('.mError')
    if (out) {
      out.textContent = e.message || 'Try again'
      out.hidden = false
      out.scrollIntoView({ block: 'nearest' })
    } else toast(e.message || 'Try again')
  }
  async function open(kind = 'profile') {
    if (Member.block('account', () => open(kind)) || isPreview) return
    draw(kind, busy())
    const el = dlg.querySelector<HTMLElement>('.aPeople')
    try {
      const user = await BK.api('profile')
      if (!el?.isConnected || !dlg.open) return
      BK.member.displayName = user.name
      if (kind === 'devices') devices(user)
      else if (kind === 'security') security(user)
      else profile(user)
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      if (e.status === 401) Member.reset()
      else warn(e)
    }
  }
  function profile(u: Profile) {
    draw(
      'profile',
      `<div class="aSummary"><b>${esc(u.ref)}</b><span>${u.email ? esc(u.email) + ' · Demo' : s('Private site account', 'පෞද්ගලික අඩවියේ ගිණුම', 'தனிப்பட்ட தளக் கணக்கு')}</span></div>
   <form class="aForm" onsubmit="event.preventDefault();Account.send(this,'profile')">
   ${field(s('Full name', 'සම්පූර්ණ නම', 'முழுப் பெயர்'), 'name', u.name, 'required maxlength="80" autocomplete="name"')}
   ${field(s('Phone · optional', 'දුරකථනය · අත්‍යවශ්‍ය නැත', 'தொலைபேசி · விருப்பம்'), 'phone', u.phone, 'type="tel" maxlength="23" autocomplete="tel"')}
   <button class="primary">${s('Save profile', 'විස්තර සුරකින්න', 'சேமிக்கவும்')}</button></form>
   <div class="ccRow">${act('security', titles().security) + act('devices', titles().devices)}</div>
   ${BK.legacyKeys().length ? b(s('Import earlier demo records from this browser', 'පැරණි ආදර්ශ දත්ත ගිණුමට ගන්න', 'பழைய மாதிரி தரவை இறக்குமதி செய்'), 'Account.migrate(this)', 'ccBtn') : ''}`,
    )
  }
  function devices(u: Profile) {
    draw(
      'devices',
      `<p>${s('Local browser session', 'මෙම බ්‍රවුසරයේ සැසිය', 'இந்த உலாவியின் அமர்வு')}</p>` +
        b(
          s('Add demo device', 'ආදර්ශ උපාංගයක් එක් කරන්න', 'மாதிரி சாதனத்தைச் சேர்'),
          'Account.device()',
          'ccBtn',
        ) +
        u.devices
          .map(
            (d) => `<div class="aSummary"><b>${esc(d.label || 'Web')}</b>
    <span>${d.current ? s('This device', 'මෙම උපාංගය', 'இந்தச் சாதனம்') + ' · ' : ''}${d.method === 'facebook' ? 'Facebook' : d.method === 'neon' ? 'Google / Email' : d.method || 'Local'}</span>
    <small>${s('Last active', 'අවසන් භාවිතය', 'கடைசிச் செயல்பாடு')} · ${fmt(d.seen)}</small>
    <small>${s('Expires', 'කල් ඉකුත් වීම', 'காலாவதி')} · ${fmt(d.until)}</small>
    ${d.current ? b(s('Sign out', 'ඉවත් වන්න', 'வெளியேறு'), 'Member.leave(this)', 'aText') : b(s('Remove device', 'උපාංගය ඉවත් කරන්න', 'சாதனத்தை நீக்கு'), "Account.remove(this,'" + d.ref + "')", 'aText')}</div>`,
          )
          .join('') +
        (u.devices.length > 1
          ? b(
              s(
                'Sign out all other devices',
                'අනෙක් සියලු උපාංගවලින් ඉවත් වන්න',
                'பிற சாதனங்களிலிருந்து வெளியேறு',
              ),
              'Account.remove(this)',
              'primary',
            )
          : ''),
    )
  }
  async function device() {
    const name = prompt(s('Demo device name', 'ආදර්ශ උපාංග නම', 'மாதிரி சாதனப் பெயர்'))
    if (name?.trim())
      try {
        window.BimLocal.addDevice(name)
        await open('devices')
      } catch (error) {
        const e = error as Error & { status?: number; reason?: string }
        warn(e)
      }
  }
  async function remove(btn: HTMLButtonElement, ref: string) {
    btn.disabled = true
    try {
      await BK.api('revoke', ref ? { ref } : { others: true })
      await open('devices')
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      btn.disabled = false
      warn(e)
    }
  }
  const securityCode = () =>
    s('Authenticator or recovery code', 'යෙදුමේ කේතය හෝ ප්‍රතිසාධන කේතය', 'செயலி அல்லது மீட்புக் குறியீடு')
  const names = (): Record<string, string> => ({
    enable: s('Enable 2FA', '2FA සක්‍රිය කරන්න', '2FA இயக்கு'),
    disable: s('Turn off 2FA', '2FA අක්‍රිය කරන්න', '2FA அணை'),
    codes: s('Replace recovery codes', 'නව ප්‍රතිසාධන කේත ලබාගන්න', 'புதிய மீட்புக் குறியீடுகள்'),
  })
  function security(u: Profile) {
    draw(
      'security',
      `<div class="aSummary"><b>${u.factor ? s('2FA is on', '2FA සක්‍රියයි', '2FA இயக்கத்தில் உள்ளது') : s('2FA is off', '2FA අක්‍රියයි', '2FA முடக்கப்பட்டுள்ளது')}</b>
   <p>${s('Local simulation only. Use 246810 for this exercise.', 'පුහුණුව සඳහා පමණයි. 246810 භාවිත කරන්න.', 'பயிற்சிக்கு மட்டும். 246810 பயன்படுத்தவும்.')}</p>
   ${u.factor ? '<span>' + s('Recovery codes left', 'ඉතිරි ප්‍රතිසාධන කේත', 'மீதமுள்ள மீட்புக் குறியீடுகள்') + ' · ' + u.left + '</span>' : ''}</div>
   ${u.factor ? b(names().codes, "Account.challenge('codes')", 'primary') + b(names().disable, "Account.challenge('disable')", 'ccBtn') : b(names().enable, 'Account.setup(this)', 'primary')}
   ${act('devices', titles().devices)}`,
    )
  }
  async function setup(btn: HTMLButtonElement) {
    btn.disabled = true
    try {
      const data = await BK.api('setup', {})
      if (!btn.isConnected || !dlg.open) return
      challenge('enable', data)
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      btn.disabled = false
      warn(e)
    }
  }
  function challenge(key: string, data: Record<string, unknown>) {
    const enable = key === 'enable'
    draw(
      'security',
      `<h3>${names()[key]}</h3>
   ${
     enable
       ? `<p>${s('Demo verification', 'ආදර්ශ සත්‍යාපනය', 'மாதிரி சரிபார்ப்பு')} · 246810</p>
    ${Club.qr(String(data.uri))}<details><summary>${s('Manual setup key', 'අතින් ඇතුළත් කරන යතුර', 'அமைப்புச் சாவி')}</summary><code>${esc(data.manual)}</code></details>`
       : ''
   }
   <p>${s('This demo applies to this browser only.', 'මෙය අදාළ වන්නේ මෙම බ්‍රවුසරයට පමණයි.', 'இந்த மாதிரி இந்த உலாவிக்கு மட்டும் பொருந்தும்.')}</p>
   <form class="aForm" onsubmit="event.preventDefault();Account.send(this,'${key}')">
   ${field(enable ? s('Six-digit code', 'ඉලක්ක හයේ කේතය', 'ஆறு இலக்கக் குறியீடு') : securityCode(), 'code', '', 'required maxlength="28" autocomplete="one-time-code" ' + (enable ? 'inputmode="numeric" pattern="[0-9]{6}"' : ''))}
   <button class="primary">${names()[key]}</button></form>${cancel()}`,
    )
  }
  async function send(form: HTMLFormElement, key: string) {
    const btn = form.querySelector<HTMLButtonElement>('button')!
    if (btn.disabled) return
    btn.disabled = true
    try {
      const result = await BK.api(key, Object.fromEntries(new FormData(form)))
      if (!form.isConnected || !dlg.open) return
      if (key === 'profile') {
        await open('profile')
        return toast(s('Profile saved', 'සුරැකුණා', 'சேமிக்கப்பட்டது'))
      }
      if (result.codes?.length) {
        draw(
          'security',
          `<h3>${s('Save your recovery codes', 'ප්‍රතිසාධන කේත සුරකින්න', 'மீட்புக் குறியீடுகளைச் சேமிக்கவும்')}</h3>
    <p>${s('Shown once. Keep these separate from your phone. Each replaces one authenticator code.', 'එක් වරක් පමණක් පෙන්වයි. දුරකථනයෙන් වෙන්ව සුරකින්න. එක කේතයක් එක්වරක් භාවිත කළ හැක.', 'ஒரு முறை மட்டுமே காண்பிக்கப்படும். தொலைபேசியிலிருந்து தனியாக வைக்கவும். ஒவ்வொன்றும் ஒரு முறை மட்டுமே செல்லும்.')}</p>
    <div class="aSummary">${result.codes.map((c) => '<code>' + esc((c.match(/.{1,5}/g) || []).join('-')) + '</code>').join('')}</div>
    ${act('security', s('I saved them', 'සුරැකුවා', 'சேமித்தேன்'), 'primary')}`,
        )
      } else await open('security')
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      btn.disabled = false
      warn(e)
    }
  }
  async function migrate(btn: HTMLButtonElement) {
    btn.disabled = true
    try {
      if (await BK.importOld()) location.reload()
      else btn.disabled = false
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      warn(e)
      btn.disabled = false
    }
  }
  return { device, open, remove, setup, challenge, send, migrate }
})()

export { Account }
