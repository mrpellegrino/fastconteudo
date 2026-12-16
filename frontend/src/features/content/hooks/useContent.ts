import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { emptyPost } from '../utils/types'
import type { PostInput, PostList, Site } from '../utils/types'
export function useContent() {
  const [token, setToken] = useState(''), [site, setSite] = useState<Site>('pontok')
  const [list, setList] = useState<PostList>({ data: [], meta: { total: 0, page: 1, pageSize: 20 } })
  const [page, setPage] = useState(1), [slug, setSlug] = useState('')
  const [form, setForm] = useState<PostInput>(emptyPost), [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [health, setHealth] = useState('Conectando…')
  useEffect(() => { void api.health().then(() => setHealth('Serviço disponível')).catch(() => setHealth('Serviço indisponível')) }, [])
  useEffect(() => {
    let active = true
    if (token) {
      queueMicrotask(() => { if (active) { setBusy(true); setError('') } })
      void api.list(site, token, page).then(result => { if (active) setList(result) }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Falha ao carregar') }).finally(() => { if (active) setBusy(false) })
    }
    return () => { active = false }
  }, [site, token, page])
  function reset() { setSlug(''); setForm(emptyPost()); setEditing(false); setNotice(''); setError('') }
  function changeSite(value: Site) {
    if (value === site) return
    setSite(value)
    setPage(1)
    setList({ data: [], meta: { page: 1, pageSize: 20, total: 0 } })
    reset()
  }
  async function run(action: () => Promise<void>) {
    setError(''); setNotice(''); setBusy(true)
    try { await action() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Ocorreu uma falha.') } finally { setBusy(false) }
  }
  function open(postSlug: string) { void run(async () => { const post = await api.read(site, postSlug, token); setSlug(post.slug); setForm({ title: post.title, excerpt: post.excerpt, content: post.content, tags: post.tags, ...(post.coverImage ? { coverImage: post.coverImage } : {}), ...(post.editorial ? { editorial: post.editorial } : {}) }); setEditing(true) }) }
  function save() { if (form.editorial) { setError('Atualize este documento pelo MCP editorial para preservar sua estrutura.'); return } void run(async () => { await api.save(site, slug, { ...form, tags: form.tags.map(tag => tag.trim()).filter(Boolean) }, token); setEditing(true); setNotice('Rascunho salvo. Publique quando estiver pronto.'); setList(await api.list(site, token, page)) }) }
  function publish(postSlug: string, value: boolean) { void run(async () => { await api.publish(site, postSlug, value, token); setList(await api.list(site, token, page)); setNotice(value ? 'Post publicado e disponível na API.' : 'Post retirado da API pública.') }) }
  function upload(file?: File) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('A imagem deve ter no máximo 5 MB.'); return }
    void run(async () => {
      const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file) })
      const result = await api.upload(base64, token); setForm(previous => ({ ...previous, coverImage: result.url })); setNotice('Imagem enviada. Salve para vincular a capa.')
    })
  }
  function logout() {
    setToken('')
    setSite('pontok')
    setPage(1)
    setList({ data: [], meta: { page: 1, pageSize: 20, total: 0 } })
    reset()
  }
  return { token, setToken, site, changeSite, list, page, setPage, slug, setSlug, form, setForm, editing, busy, error, notice, health, open, save, publish, upload, reset, logout }
}
