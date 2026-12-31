type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type Problem = {code?: string; request_id?: string; field_errors?: Record<string,string>}

const guidance: Record<number, string> = {
  0: 'Connection interrupted. Check the server record before trying again.',
  401: 'Session expired. Sign in again.',
  403: 'Access denied. Check the account and outlet.',
  409: 'Conflict. Refresh and check the latest revision.',
  422: 'Check the entered values.',
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly problem: Problem = {}) {
    super(guidance[status] ?? 'Request failed. Check the server record before trying again.')
    this.name = 'ApiError'
  }
}

export function apiUrl(path: string) {
  const base = new URL('/api/v1/', import.meta.env?.VITE_CATALOG_API || location.origin)
  const url = new URL(path, base)
  if (!url.href.startsWith(base.href)) throw new TypeError('Expected an API-relative path')
  return url
}

// A cookie change in another tab invalidates all mounted account data.
const sessions = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('bimketha-session') : undefined
if(sessions) sessions.onmessage = () => location.reload()
if(typeof window !== 'undefined') window.addEventListener('pageshow', event => {
  if(event.persisted) location.reload()
})

export async function request<T>(path: string, data?: object, signal?: AbortSignal,
  method: Method = data ? 'POST' : 'GET'): Promise<T> {
  const url = apiUrl(path)
  const init: RequestInit = {
    method, credentials: 'include', cache: 'no-store', redirect: 'error', signal,
    headers: method === 'GET' ? {} : {'Content-Type':'application/json','X-Bimketha-CSRF':'1'},
    body: JSON.stringify(data),
  }
  // Only these command families persist an actor/key snapshot for safe replay.
  const replay = method === 'POST' && data && 'key' in data && typeof data.key === 'string' &&
    data.key.length > 0 && /^(payments|payments\/[0-9a-f-]+\/refunds|orders|quotes|outlets\/[^/]+\/(partners|pos|delivery\/(options|[0-9a-f-]+)|inventory|warehouse(\/(desk|relocate))?|packaging(\/schedule)?|finance\/(cash|statements)|records|operations|tickets|order-center\/[0-9a-f-]+|membership|engagement\/(mine|staff))|records\/[^/]+\/(corrections\/)?[^/]+)$/.test(path)
  for (let attempt = 0; ; attempt++) {
    const retry = attempt === 0 && (method === 'GET' || replay)
    try {
      const response = await fetch(url, init)
      if (signal?.aborted) signal.throwIfAborted()
      if (response.ok && (path === 'auth/logout' || path === 'auth/verify')) sessions?.postMessage('changed')
      if (response.status === 204) return undefined as T
      if (response.ok) return await response.json()
      if (retry && [502,503,504].includes(response.status)) continue
      const problem = await response.json().catch(() => null)
      throw new ApiError(response.status, problem ?? {})
    } catch (error) {
      signal?.throwIfAborted()
      if (error instanceof ApiError) throw error
      if (!retry || !(error instanceof TypeError)) throw new ApiError(0)
    }
  }
}
