const base = import.meta.env.VITE_API_BASE || '/api'

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export type User = {
  id: string; orgId: string; name: string; email: string; role: string; roleKey: string; initials: string; permissions: string[]
}

function send(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  const method = init.method ?? 'GET'
  if (!['GET', 'HEAD'].includes(method)) headers.set('X-M3-Request', '1')
  if (init.body && typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  return fetch(base + path, { ...init, headers, credentials: 'include' }).catch((error) => {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new ApiError(0, 'No se pudo conectar con M3 Workspace.')
  })
}

let refreshing: Promise<boolean> | undefined
function refresh() {
  if (!refreshing) {
    const rotate = async () => (await send('/auth/refresh', { method: 'POST' })).ok
    const renew = navigator.locks
      ? navigator.locks.request('m3-session-refresh', async () => (await send('/auth/me')).ok || rotate())
      : rotate()
    refreshing = Promise.resolve(renew).finally(() => { refreshing = undefined })
  }
  return refreshing
}

async function request(path: string, init: RequestInit = {}) {
  let response = await send(path, init)
  if (response.status === 401 && !['/auth/login', '/auth/logout'].includes(path)) {
    if (await refresh()) response = await send(path, init)
    if (response.status === 401) window.dispatchEvent(new Event('m3:expired'))
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    const details = error?.fields?.[0]
    const message = typeof error?.message === 'string' ? error.message : 'No se pudo completar la operación.'
    throw new ApiError(response.status, details ? `${message} ${details.field ? `${details.field}: ` : ''}${details.message}` : message)
  }
  return response
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await request(path, init)
  return response.status === 204 ? undefined as T : response.json()
}

export function json(method: string, data?: unknown): RequestInit {
  return { method, ...(data === undefined ? {} : { body: JSON.stringify(data) }) }
}

export async function download(path: string, filename: string) {
  const response = await request(path)
  const object = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = object
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(object), 5000)
}
