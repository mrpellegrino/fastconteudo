import { useState } from 'react'
import { useContent } from '../hooks/useContent'
import { PostEditor } from '../components/PostEditor'
import { PostCard } from '../components/PostCard'
import type { Site } from '../utils/types'
export function ContentScreen() {
  const model = useContent(), [key, setKey] = useState('')
  return <div className="shell">
    <header><a className="brand" href="./"><span className="brand-icon">f</span>fastconteudo<span className="personal">PESSOAL</span></a><span className="health">● {model.health}</span></header>
    <main><div className="intro"><span className="eyebrow">SEU CENTRO EDITORIAL</span><h1>Uma boa ideia.<br /><span>Todos os seus canais.</span></h1><p>Organize, revise e publique. Seus sites recebem o conteúdo daqui.</p></div>
      {!model.token ? <form className="login" onSubmit={event => { event.preventDefault(); model.setToken(key); setKey('') }}><h2>Entre no seu espaço</h2><p className="muted">Use a chave administrativa configurada no serviço.</p><label>Chave de acesso<input type="password" autoComplete="off" required minLength={32} value={key} onChange={event => setKey(event.target.value)} /></label><button>Entrar</button></form> : <>
        <div className="toolbar"><div className="tabs" aria-label="Site">{(['pontok', 'biddinghand'] as Site[]).map(site => <button key={site} disabled={model.busy} className={model.site === site ? 'active' : 'quiet'} aria-pressed={model.site === site} onClick={() => model.changeSite(site)}>{site === 'pontok' ? 'PontoK' : 'BiddingHand'}</button>)}</div><button className="quiet" disabled={model.busy} onClick={model.logout}>Sair</button></div>
        {model.error && <div className="alert error" role="alert">{model.error}</div>}{model.notice && <div className="alert" role="status">{model.notice}</div>}
        <div className="workspace"><section className="library" id="biblioteca"><div className="section-heading"><div><span className="eyebrow">BIBLIOTECA</span><h2>Seus posts <span className="count">{model.list.meta.total}</span></h2></div></div>
          {model.busy && <p role="status">Carregando…</p>}
          {!model.busy && !model.list.data.length && <div className="empty"><span>↗</span><h3>O próximo post começa aqui</h3><p>Crie seu primeiro texto no editor ou envie pelo Codex.</p></div>}
          {model.list.data.map(post => <PostCard key={post.slug} post={post} model={model} />)}
          <nav className="pagination" aria-label="Paginação"><button className="quiet" disabled={model.busy || model.page === 1} onClick={() => model.setPage(model.page - 1)}>Anterior</button><span>Página {model.page}</span><button className="quiet" disabled={model.busy || model.page * 20 >= model.list.meta.total} onClick={() => model.setPage(model.page + 1)}>Próxima</button></nav>
        </section><PostEditor model={model} /></div>
      </>}<footer>fastconteudo <span>Uma fonte para todos os seus posts.</span></footer></main>
  </div>
}
