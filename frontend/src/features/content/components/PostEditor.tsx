import type { useContent } from '../hooks/useContent'
import { apiUrl } from '../../../common/http'
import { EditorialPreview } from './EditorialPreview'
export function PostEditor({ model }: { model: ReturnType<typeof useContent> }) {
  const { form, setForm, busy } = model
  if (form.editorial) return <EditorialPreview editorial={form.editorial} reset={model.reset} busy={busy}
    validate={model.validate} diagnostic={model.diagnostic?.target === 'preview' ? model.diagnostic : undefined} />
  return <form className="editor" onSubmit={event => { event.preventDefault(); model.save() }}>
    <div className="section-heading"><div><span className="eyebrow">ESPAÇO DE CRIAÇÃO</span><h2>{model.editing ? 'Editar post' : 'Novo post'}</h2></div><button type="button" className="quiet" disabled={busy} onClick={model.reset}>Limpar</button></div>
    <p className="muted">Textos em Markdown. Salvar uma edição devolve o post para rascunho.</p>
    <label>Slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} disabled={model.editing || busy} value={model.slug} onChange={event => model.setSlug(event.target.value)} placeholder="meu-novo-artigo" /></label>
    <label>Título<input required maxLength={200} value={form.title} disabled={busy} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="Uma ideia que merece ser publicada" /></label>
    <label>Resumo<textarea rows={2} maxLength={500} value={form.excerpt} disabled={busy} onChange={event => setForm({ ...form, excerpt: event.target.value })} /></label>
    <label>Conteúdo<textarea className="markdown" rows={14} required maxLength={200000} value={form.content} disabled={busy} onChange={event => setForm({ ...form, content: event.target.value })} placeholder="## Comece sua história aqui" /></label>
    <label>Tags, separadas por vírgula<input value={form.tags.join(',')} disabled={busy} onChange={event => setForm({ ...form, tags: event.target.value.split(',') })} /></label>
    <label>Capa · PNG, JPEG ou WebP, até 5 MB<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={event => model.upload(event.target.files?.[0])} /></label>
    {form.coverImage && <img className="cover" src={`${apiUrl}${form.coverImage}`} alt="Capa do post" />}
    <button disabled={busy} type="submit">{busy ? 'Aguarde…' : 'Salvar rascunho'}</button>
  </form>
}
