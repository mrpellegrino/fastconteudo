import { sitesApi } from '../services/sitesApi'
import { actionLabel } from '../utils/sites'
import type { Action, Credential, IssueResult, Site } from '../utils/types'
import { CopyValue } from './CopyValue'

interface Props {
  site: Site
  ask: (action: Action, key: Credential) => void
}

function AccessLine({ site, ask, kind }: Props & { kind: Credential }) {
  const read = kind === 'apiKey'
  const pair = kind === 'both'
  const active = read ? site.hasApiKey : pair ? site.hasApiKey && site.hasSecret : site.hasSecret
  return <section className="site-access">
    <div>
      <h3>{read ? 'API Key' : pair ? 'As duas chaves' : 'Secret'}
        {!pair && <span className={active ? 'badge published' : 'badge'}>{active ? 'Ativa' : 'Inativa'}</span>}
      </h3>
      {!pair && <p>{read ? 'Leitura dos posts publicados pelo servidor do blog.' : 'Envio e publicação pelo MCP ou servidor, sem o cabeçalho Origin.'}</p>}
    </div>
    <div className="site-actions">
      <button className="quiet" onClick={() => ask('rotate', kind)}>{actionLabel(site, 'rotate', kind)}</button>
      {active && <button className="site-danger" onClick={() => ask('revoke', kind)}>{actionLabel(site, 'revoke', kind)}</button>}
    </div>
  </section>
}

export function SiteCredentials({ site, ask }: Props) {
  return <>
    <div className="site-feed">
      <h3>Leitura entre servidores</h3>
      <CopyValue key={site.id} name="URL" value={sitesApi.feedUrl(site.id)} />
      <p>Faça um GET com <code>Authorization: Bearer &lt;API_KEY&gt;</code>. Use o Secret no lugar da API Key para publicar.</p>
      <p>Guarde as chaves no servidor. Nunca as coloque no código do navegador ou na URL.</p>
    </div>
    {(['apiKey', 'secret', 'both'] as const).map(kind =>
      <AccessLine key={kind} site={site} ask={ask} kind={kind} />)}
  </>
}

export function IssuedCredentials({ result, done }: { result: IssueResult; done: () => void }) {
  return <>
    <p className="site-warning">Exibição única. Copie e guarde os valores agora. Para recuperar o acesso depois, será necessário renovar a chave.</p>
    {result.apiKey && <CopyValue name="API Key" value={result.apiKey} hidden />}
    {result.secret && <CopyValue name="Secret" value={result.secret} hidden />}
    <p>Use a API Key para ler e o Secret para publicar. Guarde cada valor como uma variável protegida no servidor ou no MCP.</p>
    <div className="site-actions"><button onClick={done}>Já guardei</button></div>
  </>
}
