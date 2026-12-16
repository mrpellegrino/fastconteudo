function getApiUrl() {
  // O painel compilado e a API compartilham a origem e a pasta pública do proxy.
  const base = new URL('.', window.location.href)
  if (import.meta.env.DEV && import.meta.env.VITE_API_URL) {
    const configured = new URL(import.meta.env.VITE_API_URL, base)
    const loopback = ['localhost', '127.0.0.1', '[::1]']
    if (loopback.includes(base.hostname) && loopback.includes(configured.hostname) &&
        ['http:', 'https:'].includes(configured.protocol)) return configured.origin
  }
  return base.href.slice(0, -1)
}

export const apiUrl = getApiUrl()

export class SessionExpiredError extends Error {
  constructor() {
    super('A sessão expirou. Entre novamente.')
  }
}

export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string, body: unknown) {
    super(message, { cause: body })
    this.status = status
  }
}

export async function request<T>(path: string, token: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    signal,
    mode: import.meta.env.PROD ? 'same-origin' : 'cors',
    redirect: 'error',
    cache: 'no-store',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    if (response.status === 401 && token) throw new SessionExpiredError()
    if (response.status === 401) throw new Error('Usuário ou senha inválidos.')
    if (response.status === 429) throw new Error('Muitas tentativas. Aguarde um momento e tente novamente.')
    const error = await response.json().catch(() => null) as { message?: string | string[] } | null
    const message = Array.isArray(error?.message) ? error.message.join('; ') : error?.message
    throw new HttpError(response.status, message ?? 'Não foi possível acessar o serviço.', error)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
