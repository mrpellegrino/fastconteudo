import { apiUrl, request } from '../../../common/http'
import type { Action, Credential, IssueResult, Site, SiteInput } from '../utils/types'

export const sitesApi = {
  list: (token: string) => request<{ data: Site[] }>('/admin/sites', token),
  create: (data: SiteInput, token: string) => request<IssueResult>('/admin/sites', token, 'POST', data),
  update: ({ id, name, origins }: SiteInput, token: string) =>
    request<Site>(`/admin/sites/${encodeURIComponent(id)}`, token, 'PUT', { name, origins }),
  changeKeys: (id: string, action: Action, key: Credential, token: string) =>
    request<IssueResult>(`/admin/sites/${encodeURIComponent(id)}/${action}`, token, 'POST', { key }),
  feedUrl: (id: string) => `${apiUrl}/api/v1/posts?site=${encodeURIComponent(id)}`,
}
