import type { site } from './site-model'
import type { Sales } from '../promotions/sales'
import type { Account, Device } from '../account/profiles'
export type { SaleEvent, SalePrice as PriceRow } from '../promotions/sales'
export type { RecipeEntry } from '../recipes/recipe-book'
export type { Order } from '../orders/fulfillment'
export type Profile = Omit<Account, 'data'> & { devices: (Device & { current?: boolean })[]; left: number }
export type Basket = Record<string, number>
type Standard = (typeof site.campaigns)[number]
export type FlashGroup = Pick<
  Standard,
  'id' | 'version' | 'on' | 'end' | 'start' | 'title' | 'label' | 'trigger' | 'delay' | 'frequency'
> & {
  kind: 'flash'
  sale: import('../promotions/sales').SaleEvent
  rows: import('../promotions/sales').SalePrice[]
}
export type Campaign = Standard | FlashGroup
export type Deal =
  | {
      key: string
      name?: string
      label: string
      discount: number
      better?: boolean
      min?: number
      lines?: (ReturnType<typeof Sales.savings>['lines'][number] & { name?: string[] })[]
    }
  | null
  | undefined
export type Recipient = Record<string, string>
export type GiftDesign = { ribbon: number; card: number; box: number; surprise?: boolean }
export type GiftDraft = {
  kind: string
  items: Basket
  source: Basket
  design?: GiftDesign
  slot?: string | null
  recipient: Recipient
  others?: import('../orders/fulfillment').Recipient[]
  extraText?: string
  pay: number
  attachment?: Attachment
  reviewedTotal?: number
}

export type Prize = { day: string; idx?: number; used?: boolean; claimed?: boolean; value: number }
export type Attachment = { id: string; type: string }
interface SpeechInput {
  lang: string
  abort(): void
  start(): void
  onerror: () => void
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
}
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext
    SpeechRecognition: new () => SpeechInput
    webkitSpeechRecognition: new () => SpeechInput
    BarcodeDetector: typeof BarcodeDetector
  }
  interface WindowEventMap {
    'store-failure': CustomEvent<{ status?: number; reason?: string; message?: string }>
    beforeinstallprompt: Event & { prompt(): Promise<void> }
  }
  var BarcodeDetector: {
    new (options: { formats: string[] }): {
      detect(frame: ImageBitmapSource): Promise<{ rawValue: string }[]>
    }
  }
}
