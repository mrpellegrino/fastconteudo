import { useEffect, useRef } from 'react'
import { useSiteManager } from '../hooks/useSiteManager'
import type { ManagerProps } from '../hooks/useSiteManager'
import { SiteForm } from '../components/SiteForm'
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
    manage: 'Gerenciar sites', edit: 'Editar site', create: 'Novo site', issued: 'Guarde suas credenciais',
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
    {view.mode === 'manage' && site && <>
      <div className="site-picker">
        <label>Site
          <select value={site.id} onChange={event => model.select(event.target.value)}>
            {props.sites.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
          </select>
        </label>
        <button onClick={() => model.show({ mode: 'create' })}>Novo site</button>
      </div>
      <div className="site-description">
        <span>{site.origins.length ? site.origins.join(' · ') : 'Acesso entre servidores'}</span>
        <button className="quiet" onClick={() => model.show({ mode: 'edit' })}>Editar site</button>
      </div>
      <SiteCredentials site={site} ask={model.ask} />
    </>}
    {(view.mode === 'create' || view.mode === 'edit') &&
      <SiteForm site={view.mode === 'edit' ? site : undefined} busy={busy} cancel={site ? back : undefined} save={model.save} />}
    {view.mode === 'confirm' && site && <>
      <p><strong>{site.name}</strong> · {site.id}</p>
      <p>{view.action === 'rotate'
        ? 'Cada nova chave aparece uma única vez. Se existe uma chave ativa, ela para de funcionar imediatamente. Atualize as integrações que usam essa chave.'
        : 'As integrações que usam a credencial revogada perdem acesso imediatamente. Para retomar o acesso, emita uma nova chave.'}</p>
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
