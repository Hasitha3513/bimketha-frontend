import { brandName, logo } from '../../shared/brand'
import { site, SiteModel } from './core'

export function StoreLogo() {
  const src = SiteModel.photo(site.logo, logo)
  // The official seal already contains the name in Sinhala and English.
  const sealOnly = src === logo && site.brand === brandName
  return (
    <a className={sealOnly ? 'logo storeSeal' : 'logo'} href="/" aria-label={site.brand}>
      <img src={src} alt="" />
      {!sealOnly && <span>{site.brand}</span>}
    </a>
  )
}
