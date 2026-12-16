import { useEffect, useRef } from 'react'
import { useSiteManager } from '../hooks/useSiteManager'
import type { ManagerProps } from '../hooks/useSiteManager'
import { SiteForm } from '../components/SiteForm'
import { McpGuide } from '../components/McpGuide'
import { McpConnections } from '../components/McpConnections'
import { IssuedCredentials, SiteCredentials } from '../components/SiteCredentials'
import '../components/sites.css'

export function SiteManager(props: ManagerProps) {
  const model = useSiteManager(props)
  const { view, site, busy } = model
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const canClose = !busy && view.mode !== 'issued'
  const back = () => model.show({ mode: 'manage' })
  const heading = view.mode === 'confirm' ? view.label : {
    manage: 'Gerenciar sites', connect: 'Conectar minha IA', edit: 'Editar site', create: 'Novo site', issued: 'Guarde suas credenciais',
  }[view.mode]

  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(() => {
    title.current?.focus()
    dialog.current?.scrollTo(0, 0)
  }, [view.mode])

  return <dialog ref={dialog} className="site-manager" aria-labelledby="site-heading"
    onCancel={event => { if (!canClose) event.preventDefault() }} onClose={props.onClose}>
    <div className="site-heading">
      <div>
        <span className="eyebrow">CANAIS E ACESSO</span>
        <h2 tabIndex={-1} ref={title} id="site-heading">{heading}</h2>
      </div>
      {canClose && <button className="quiet" onClick={() => dialog.current?.close()}>Fechar</button>}
    </div>
    {model.notice && <div className="alert" role="status">{model.notice}</div>}
    {(view.mode === 'manage' || view.mode === 'connect') && site &&
      <div className="site-picker">
        <label>Site
          <select value={site.id} disabled={busy} onChange={event => model.select(event.target.value)}>
            {props.sites.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
          </select>
        </label>
        {view.mode === 'manage'
          ? <button onClick={() => model.show({ mode: 'create' })}>Novo site</button>
          : <button className="quiet" disabled={busy} onClick={back}>Gerenciar sites</button>}
      </div>}
    {view.mode === 'connect' && site &&
      <McpConnections key={site.id} site={site.id} token={props.token} busy={busy} run={model.run} onSessionExpired={props.onSessionExpired} />}
    {view.mode === 'manage' && site && <>
      <div className="site-description">
        <span>Configurações do site</span>
        <button className="quiet" onClick={() => model.show({ mode: 'edit' })}>Editar site</button>
      </div>
      <section className="site-feed connect-start">
        <div>
          <h3>Conexões com IA</h3>
          <p>Envie uma única instrução para configurar o MCP deste site. Gerencie cada acesso separadamente.</p>
        </div>
        <button onClick={() => model.show({ mode: 'connect' })}>Conectar minha IA</button>
      </section>
      <McpGuide key={site.id} siteId={site.id} />
      <SiteCredentials site={site} ask={model.ask} />
    </>}
    {(view.mode === 'create' || view.mode === 'edit') &&
      <SiteForm site={view.mode === 'edit' ? site : undefined} busy={busy} cancel={site ? back : undefined} save={model.save} />}
    {view.mode === 'confirm' && site && <>
      <p><strong>{site.name}</strong> · {site.id}</p>
      <p>{view.action === 'rotate'
        ? 'Os segredos aparecem uma única vez. As credenciais substituídas param de funcionar imediatamente. Atualize as integrações que as utilizam.'
        : 'As integrações afetadas perdem acesso imediatamente. Para recuperar o acesso, gere novas credenciais.'}</p>
      <p>As conexões feitas por instrução continuam válidas. Para revogar uma delas, abra “Conectar minha IA”.</p>
      <div className="site-actions">
        <button disabled={busy} className="quiet" onClick={back}>Cancelar</button>
        <button disabled={busy} onClick={model.confirm}>Confirmar</button>
      </div>
    </>}
    {view.mode === 'issued' && <>
      <p><strong>{view.issued.site.name}</strong> · {view.issued.site.id}</p>
      <IssuedCredentials result={view.issued} done={back} />
    </>}
    {model.error && <div className="alert error" role="alert">{model.error}</div>}
    {busy && <p role="status">Salvando…</p>}
  </dialog>
}
