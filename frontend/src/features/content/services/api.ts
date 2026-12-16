import { HttpError, request } from '../../../common/http'
import type { NativeEditorial } from '../utils/editorial'
import type { EditorialQuality, Post, PostInput, PostList } from '../utils/types'

export function rejectedQuality(error: unknown) {
  if (!(error instanceof HttpError) || error.status !== 422) return
  const body = error.cause as { quality?: EditorialQuality } | null
  if (body?.quality?.canPublish === false && Array.isArray(body.quality.issues)) return body.quality
}

export const api = {
  health: () => request<{ status: string }>('/health', ''),
  login: (username: string, password: string) =>
    request<{ token: string }>('/admin/login', '', 'POST', { username, password }),
  logout: (token: string) => request<void>('/admin/logout', token, 'POST'),
  list: (site: string, token: string, page = 1) =>
    request<PostList>(`/admin/posts?site=${encodeURIComponent(site)}&page=${page}&pageSize=20`, token),
  read: (site: string, slug: string, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}`, token),
  validate: (site: string, slug: string, editorial: NativeEditorial, token: string) =>
    request<{ quality: EditorialQuality }>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}/validate`, token, 'POST', editorial),
  save: (site: string, slug: string, data: PostInput, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}`, token, 'PUT', data),
  publish: (site: string, slug: string, publish: boolean, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}/${publish ? 'publish' : 'unpublish'}`, token, 'POST'),
  upload: (site: string, base64: string, token: string) =>
    request<{ url: string }>(`/admin/media?site=${encodeURIComponent(site)}`, token, 'POST', { base64 }),
}
