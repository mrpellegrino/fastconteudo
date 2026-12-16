import type { Action, Credential, Site } from './types'

export function parseOrigins(value: string): string[] {
  const origins = value.split(/\r?\n/).map(item => item.trim()).filter(Boolean)
  if (origins.length > 20) throw new Error('Informe até 20 origens, uma por linha.')
  return [...new Set(origins.map((origin, index) => {
    const error = new Error(`Revise a origem ${index + 1}. Use HTTPS sem caminho, usuário ou parâmetros. HTTP só é permitido localmente.`)
    if (origin.length > 300 || !/^https?:\/\/[^/\\?@#*\s]+\/?$/i.test(origin) || !URL.canParse(origin)) throw error
    const url = new URL(origin)
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw error
    return url.origin
  }))]
}

export function actionLabel(site: Site, action: Action, key: Credential) {
  const names = { apiKey: 'API Key', secret: 'Secret', both: 'ambas' }
  const active = key === 'both' ? site.hasApiKey || site.hasSecret : key === 'apiKey' ? site.hasApiKey : site.hasSecret
  return `${action === 'revoke' ? 'Revogar' : active ? 'Renovar' : 'Emitir'} ${names[key]}`
}
