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

const api = new URL('/api/v1/', import.meta.env.VITE_CATALOG_API || location.origin)

export async function request<T>(path: string, data?: object, signal?: AbortSignal, method: 'GET'|'POST'|'PATCH'|'DELETE' = data ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(new URL(path, api), {
    method, credentials: 'include', cache: 'no-store', signal,
    headers: method !== 'GET' ? { 'Content-Type': 'application/json', 'X-Bimketha-CSRF': '1' } : {},
    body: JSON.stringify(data),
  })
  if (!response.ok) throw Object.assign(new Error(response.statusText), { status: response.status })
  return response.status === 204 ? undefined as T : response.json()
}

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
  const [page, filters] = await Promise.all([request<Page>('products?' + query, undefined, signal), categories])
  return { ...page, categories: filters }
}
