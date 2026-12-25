import { ensure, integer } from '../../shared/storage.ts'
import type { Product } from './types.ts'
export function addVariant(products: Product[], parent: number, size: string, price: number) {
  const source = products[parent]
  ensure(
    source &&
      source.variantOf === undefined &&
      size.trim() &&
      size.trim().length <= 22 &&
      integer(price) &&
      price <= 99999999,
    'Select a base SKU, pack size and unit price.',
  )
  ensure(
    !products.some(
      (p, i) =>
        (i === parent || p.variantOf === parent) &&
        p.size?.trim().toLowerCase() === size.trim().toLowerCase(),
    ),
    'Pack size already exists.',
  )
  const sku = products.length
  products.push({ ...structuredClone(source), variantOf: parent, size: size.trim(), price, hidden: true })
  return sku
}
