import { useState } from 'react'
import { SiteManager } from '../../sites/screens/SiteManager'
import { useContent } from '../hooks/useContent'
import { PostEditor } from '../components/PostEditor'
import { PostCard } from '../components/PostCard'

export function ContentScreen() {
  const model = useContent()
  const [key, setKey] = useState('')
  const [managing, setManaging] = useState(false)
  const { busy, list, page } = model

  return <div className="shell">
    <header>
      <a className="brand" href="./"><span className="brand-icon">f</span>fastconteudo<span className="personal">PESSOAL</span></a>
      <span className="health">● {model.health}</span>
    </header>
    <main>
      <div className="intro">
        <span className="eyebrow">SEU CENTRO EDITORIAL</span>
        <h1>Uma boa ideia.<br /><span>Todos os seus canais.</span></h1>
        <p>Organize, revise e publique. Seus sites recebem o conteúdo daqui.</p>
      </div>
      {!model.token ? <form className="login" onSubmit={event => {
        event.preventDefault()
        model.login(key)
        setKey('')
      }}>
        <h2>Entre no seu espaço</h2>
        <p className="muted">Use a chave administrativa configurada no serviço.</p>
        <label>Chave de acesso
          <input type="password" autoComplete="off" required minLength={32} disabled={busy}
            value={key} onChange={event => setKey(event.target.value)} />
        </label>
        {model.error && <div className="alert error" role="alert">{model.error}</div>}
        <button disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form> : <>
        <div className="toolbar">
          <nav className="tabs" aria-label="Sites">
            {model.sites.map(site => <button key={site.id} title={site.id} disabled={busy}
              className={model.site === site.id ? 'active' : 'quiet'} aria-pressed={model.site === site.id}
              onClick={() => model.changeSite(site.id)}>{site.name}</button>)}
          </nav>
          <div className="site-actions">
            <button className="quiet" aria-haspopup="dialog" disabled={busy} onClick={() => setManaging(true)}>Gerenciar sites</button>
            <button className="quiet" disabled={busy} onClick={model.logout}>Sair</button>
          </div>
        </div>
        {managing && <SiteManager token={model.token} sites={model.sites} current={model.site}
          onUpdate={model.updateSite} onClose={() => setManaging(false)} />}
        {model.error && <div className="alert error" role="alert">{model.error}</div>}
        {model.notice && <div className="alert" role="status">{model.notice}</div>}
        {model.site ? <div className="workspace">
          <section className="library" id="biblioteca">
            <div className="section-heading">
              <div><span className="eyebrow">BIBLIOTECA</span><h2>Seus posts <span className="count">{list.meta.total}</span></h2></div>
            </div>
            {busy && <p role="status">Carregando…</p>}
            {!busy && !model.error && !list.data.length && <div className="empty">
              <span>↗</span><h3>O próximo post começa aqui</h3>
              <p>Crie seu primeiro texto no editor ou envie pelo Codex.</p>
            </div>}
            {list.data.map(post => <PostCard key={post.slug} post={post} model={model} />)}
            <nav className="pagination" aria-label="Paginação">
              <button className="quiet" disabled={busy || page === 1} onClick={() => model.setPage(page - 1)}>Anterior</button>
              <span>Página {page}</span>
              <button className="quiet" disabled={busy || page * list.meta.pageSize >= list.meta.total}
                onClick={() => model.setPage(page + 1)}>Próxima</button>
            </nav>
          </section>
          <PostEditor key={model.site} model={model} />
        </div> : <div className="empty">Cadastre o primeiro canal em Gerenciar sites.</div>}
      </>}
      <footer>fastconteudo <span>Uma fonte para todos os seus posts.</span></footer>
    </main>
  </div>
}
