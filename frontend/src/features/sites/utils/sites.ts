import type { Action, Credential, Site } from './types'

export function actionLabel(site: Site, action: Action, key: Credential) {
  const names = { client: 'par do site', secret: 'token MCP', both: 'ambos' }
  const active = key === 'both' ? site.clientId || site.hasSecret : key === 'client' ? site.clientId : site.hasSecret
  return `${action === 'revoke' ? 'Revogar' : active ? 'Renovar' : 'Emitir'} ${names[key]}`
}

export function blogEnv(url: string, clientId: string, clientSecret: string) {
  return [
    `FASTCONTEUDO_URL=${url}`,
    `FASTCONTEUDO_CLIENT_ID=${clientId}`,
    `FASTCONTEUDO_CLIENT_SECRET=${clientSecret}`,
  ].join('\n')
}
