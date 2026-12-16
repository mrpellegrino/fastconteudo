import { request } from '../../../common/http'
import type { Post, PostInput, PostList } from '../utils/types'

export const api = {
  health: () => request<{ status: string }>('/health', ''),
  login: (username: string, password: string) =>
    request<{ token: string }>('/admin/login', '', 'POST', { username, password }),
  logout: (token: string) => request<void>('/admin/logout', token, 'POST'),
  list: (site: string, token: string, page = 1) =>
    request<PostList>(`/admin/posts?site=${encodeURIComponent(site)}&page=${page}&pageSize=20`, token),
  read: (site: string, slug: string, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}`, token),
  save: (site: string, slug: string, data: PostInput, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}`, token, 'PUT', data),
  publish: (site: string, slug: string, publish: boolean, token: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(site)}/${encodeURIComponent(slug)}/${publish ? 'publish' : 'unpublish'}`, token, 'POST'),
  upload: (site: string, base64: string, token: string) =>
    request<{ url: string }>(`/admin/media?site=${encodeURIComponent(site)}`, token, 'POST', { base64 }),
}
