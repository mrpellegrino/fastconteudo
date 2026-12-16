import type { Post, PostInput, PostList, Site } from '../utils/types'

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

async function request<T>(path: string, token: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    mode: import.meta.env.PROD ? 'same-origin' : 'cors',
    redirect: 'error',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    if (response.status === 401) throw new Error('Chave de acesso inválida.')
    const error = await response.json().catch(() => null) as { message?: string | string[] } | null
    throw new Error(Array.isArray(error?.message) ? error.message.join('; ') : error?.message ?? 'Não foi possível acessar o serviço.')
  }
  return response.json() as Promise<T>
}
export const api = {
  health: () => request<{ status: string }>('/health', ''),
  list: (site: Site, token: string, page = 1) => request<PostList>(`/admin/posts?site=${site}&page=${page}&pageSize=20`, token),
  read: (site: Site, slug: string, token: string) => request<Post>(`/admin/posts/${site}/${encodeURIComponent(slug)}`, token),
  save: (site: Site, slug: string, data: PostInput, token: string) => request<Post>(`/admin/posts/${site}/${encodeURIComponent(slug)}`, token, 'PUT', data),
  publish: (site: Site, slug: string, publish: boolean, token: string) => request<Post>(`/admin/posts/${site}/${encodeURIComponent(slug)}/${publish ? 'publish' : 'unpublish'}`, token, 'POST'),
  upload: (base64: string, token: string) => request<{ url: string }>('/admin/media', token, 'POST', { base64 }),
}
