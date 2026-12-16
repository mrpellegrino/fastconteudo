import { request } from '../../../common/http'
import type { Connection, ConnectionInput, SetupLink } from '../utils/types'
import { sitesApi } from './sitesApi'

function path(site: string) {
  return `/admin/sites/${encodeURIComponent(site)}/connections`
}

export const connectionsApi = {
  async list(site: string, token: string, signal: AbortSignal) {
    const { data } = await request<{ data: Connection[] }>(path(site), token, 'GET', undefined, signal)
    if (data.some(item => item.site !== site)) throw new Error('Não foi possível confirmar o site das conexões.')
    return data
  },
  async create(site: string, input: ConnectionInput, token: string) {
    const base = new URL(sitesApi.baseUrl)
    if (base.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
      throw new Error('Abra o painel com HTTPS para gerar uma instrução privada.')
    }
    const { connection, setupPath } = await request<SetupLink>(path(site), token, 'POST', input)
    if (connection.site !== site || connection.access !== input.access || connection.status !== 'pending'
      || !/^mcp\/agent\/[a-zA-Z0-9_-]+\.md#fc_setup_[a-zA-Z0-9_-]+$/.test(setupPath)
      || !setupPath.startsWith(`mcp/agent/${connection.id}.md#`)) {
      throw new Error('Não foi possível confirmar o link de instalação. Confira a conexão antes de tentar de novo.')
    }
    return { connection, url: new URL(setupPath, base).href }
  },
  revoke(site: string, id: string, token: string) {
    return request<Connection>(`${path(site)}/${encodeURIComponent(id)}/revoke`, token, 'POST')
  },
}
