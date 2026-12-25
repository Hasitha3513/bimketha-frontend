export type Product = {
  variantOf?:number
  name: string[]
  desc: string[]
  size: string
  price: number
  img: string
  hidden?: boolean
  custom?: boolean
  cat: number
  teaStyle?: string
}
export type Content = {
  products: Product[]
  categories: string[][]
  brand: string
  order: number[]
  club: { deliveryNote?: string[]; lots: { code: string; status: string; expiry: string }[]; recipes: { on: boolean }[] }
  campaigns: { on: boolean }[]
  flashSales: unknown[]
}
