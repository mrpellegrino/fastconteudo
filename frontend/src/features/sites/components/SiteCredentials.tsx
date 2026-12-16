import { useState } from 'react'
import { sitesApi } from '../services/sitesApi'
import { actionLabel, blogEnv } from '../utils/sites'
import type { Action, Credential, IssueResult, Site } from '../utils/types'
import { CopyValue } from './CopyValue'

interface Props {
  site: Site
  ask: (action: Action, key: Credential) => void
}

function AccessLine({ site, ask, kind }: Props & { kind: Credential }) {
  const read = kind === 'client'
  const both = kind === 'both'
  const active = read ? site.clientId : both ? site.clientId && site.hasSecret : site.hasSecret
  return <section className="site-access">
    <div>
      <h3>{read ? 'Par do site' : both ? 'Par do site e token MCP manual' : 'Token MCP manual'}
        {!both && <span className={active ? 'badge published' : 'badge'}>{active ? 'Ativo' : 'Inativo'}</span>}
      </h3>
      <p>{read ? 'Client ID e Client Secret para ler os posts publicados.' : both
        ? 'Renovar ou revogar essas duas credenciais mantém as conexões de IA criadas por instrução.'
        : 'Para automações com o adaptador local. Cada IA instalada por instrução usa um acesso próprio.'}</p>
    </div>
    <div className="site-actions">
      <button className="quiet" onClick={() => ask('rotate', kind)}>{actionLabel(site, 'rotate', kind)}</button>
      {active && <button className="site-danger" onClick={() => ask('revoke', kind)}>{actionLabel(site, 'revoke', kind)}</button>}
    </div>
  </section>
}

export function SiteCredentials({ site, ask }: Props) {
  return <>
    <div className="site-feed" key={site.id}>
      <h3>Leitura pelo servidor do blog</h3>
      <CopyValue name="URL do FastConteúdo" value={sitesApi.baseUrl} />
      {site.clientId && <CopyValue name="Client ID" value={site.clientId} />}
      <CopyValue name="URL dos posts" value={sitesApi.feedUrl} />
      <p>O par de credenciais identifica o site. No servidor do blog, faça um GET com autenticação HTTP Basic. Use o Client ID como usuário e o Client Secret como senha.</p>
    </div>
    {(['client', 'secret', 'both'] as const).map(kind =>
      <AccessLine key={kind} site={site} ask={ask} kind={kind} />)}
  </>
}

function BlogCredentials({ clientId, clientSecret }: { clientId: string; clientSecret: string }) {
  const [message, setMessage] = useState('')
  async function copyEnv() {
    try {
      await navigator.clipboard.writeText(blogEnv(sitesApi.baseUrl, clientId, clientSecret))
      setMessage('As três variáveis do site foram copiadas.')
    } catch {
      setMessage('Cópia automática indisponível. Copie os três campos acima manualmente.')
    }
  }

  return <section className="site-feed">
    <h3>Servidor do blog</h3>
    <p>Guarde estas três variáveis apenas no servidor. Nunca as inclua no código do navegador ou na URL.</p>
    <CopyValue name="URL do FastConteúdo" value={sitesApi.baseUrl} />
    <CopyValue name="Client ID" value={clientId} />
    <CopyValue name="Client Secret" value={clientSecret} hidden />
    <button onClick={copyEnv}>Copiar .env do site</button>
    {message && <p role="status">{message}</p>}
  </section>
}

export function IssuedCredentials({ result, done }: { result: IssueResult; done: () => void }) {
  return <>
    <p className="site-warning">Exibição única. Guarde os segredos agora. Se perder um deles, será preciso renovar o acesso correspondente.</p>
    {result.clientId && result.clientSecret &&
      <BlogCredentials clientId={result.clientId} clientSecret={result.clientSecret} />}
    {result.secret && <section className="site-feed">
      <h3>Publicação pelo Codex</h3>
      <p>Use este token apenas em <code>FASTCONTEUDO_TOKEN</code> no MCP do site <strong>{result.site.id}</strong>.</p>
      <CopyValue name="Token MCP" value={result.secret} hidden />
    </section>}
    <div className="site-actions"><button onClick={done}>Já guardei</button></div>
  </>
}
