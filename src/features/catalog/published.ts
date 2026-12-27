import { request } from '../../shared/api'
export { request }
export type Category = { slug: string; name: string }
export type Pack = {
  sku: string; available: number; size: number; unit: string; price: string; original: string
  promotion: string | null; changes_at: string | null
}
export type Product = {
  id: string; slug: string; revision: string; name: string; description: string
  category: Category; media: string[]; packs: Pack[]; ends: string | null
}
export type Page = { items: Product[]; next_cursor: string | null }

export async function loadCatalog(params: URLSearchParams, signal: AbortSignal) {
  const query = new URLSearchParams({ outlet: params.get('outlet') || 'hq', locale: params.get('locale') || 'en' })
  const slug = params.get('product')
  if (slug) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw Object.assign(new Error(), { status: 404 })
    const item = await request<Product>('products/' + slug + '?' + query, undefined, signal)
    return { items: [item], next_cursor: null, categories: [] }
  }
  const categories = request<Category[]>('categories?' + query, undefined, signal)
  for (const key of ['category', 'q', 'cursor']) {
    const value = params.get(key)
    if (value) query.set(key, value)
  }
  const [page, filters] = await Promise.all([request<Page>((params.has('offers')?'offers?':'products?') + query, undefined, signal), categories])
  return { ...page, categories: filters }
}
