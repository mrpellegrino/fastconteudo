import { useEffect, useRef, useState } from 'react'
import { SessionExpiredError } from '../../../common/http'
import { sitesApi } from '../../sites/services/sitesApi'
import type { Site } from '../../sites/utils/types'
import { api, rejectedQuality } from '../services/api'
import { emptyPost } from '../utils/types'
import type { EditorialQuality, PostInput, PostList } from '../utils/types'

type Diagnostic =
  | { target: 'preview'; report: EditorialQuality }
  | { target: 'preview'; error: string }
  | { target: 'card'; slug: string; report: EditorialQuality }

function emptyList(): PostList {
  return { data: [], meta: { total: 0, page: 1, pageSize: 20 } }
}

export function useContent() {
  const [token, setToken] = useState('')
  const [sites, setSites] = useState<Site[]>([])
  const [site, setSite] = useState('')
  const [list, setList] = useState<PostList>(emptyList)
  const [slug, setSlug] = useState('')
  const [form, setForm] = useState<PostInput>(emptyPost)
  const [editing, setEditing] = useState(false)
  const [diagnostic, setDiagnostic] = useState<Diagnostic>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [health, setHealth] = useState('Conectando…')
  const pending = useRef(false)
  const recovery = useRef<{ site: string; slug: string; form: PostInput; editing: boolean } | null>(null)
  const page = list.meta.page

  useEffect(() => {
    void api.health().then(() => setHealth('Serviço disponível')).catch(() => setHealth('Serviço indisponível'))
  }, [])

  function reset() {
    setSlug('')
    setForm(emptyPost())
    setEditing(false)
    setDiagnostic(undefined)
    setNotice('')
    setError('')
  }

  // Uma operação termina antes de trocar o site, inclusive durante a leitura de arquivos.
  async function run(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setDiagnostic(undefined)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (cause) {
      if (cause instanceof SessionExpiredError) return expireSession(cause)
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a operação.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function login(username: string, password: string) {
    void run(async () => {
      const { token: session } = await api.login(username, password)
      const { data } = await sitesApi.list(session)
      const draft = recovery.current
      const first = data.find(item => item.id === draft?.site) ?? data.find(item => item.id === 'pontok') ?? data[0]
      const posts = first ? await api.list(first.id, session) : emptyList()
      setToken(session)
      setSites(data)
      setSite(first?.id ?? '')
      setList(posts)
      if (draft && first && draft.site === first.id) {
        setSlug(draft.slug)
        setForm(draft.form)
        setEditing(draft.editing)
        setNotice(`Texto recuperado em ${first.name}. Revise antes de salvar.`)
      }
      recovery.current = null
    })
  }

  function updateSite(updated: Site) {
    setSites(items => items.some(item => item.id === updated.id)
      ? items.map(item => item.id === updated.id ? updated : item)
      : [...items, updated])
    if (!site) setSite(updated.id)
  }

  function changeSite(id: string) {
    if (id === site) return
    void run(async () => {
      setSite(id)
      setList(emptyList())
      reset()
      setList(await api.list(id, token))
    })
  }

  function setPage(next: number) {
    void run(async () => setList(await api.list(site, token, next)))
  }

  function open(postSlug: string) {
    void run(async () => {
      const post = await api.read(site, postSlug, token)
      setSlug(post.slug)
      setForm({
        title: post.title, excerpt: post.excerpt, content: post.content, tags: post.tags,
        ...(post.coverImage ? { coverImage: post.coverImage } : {}),
        ...(post.editorial ? { editorial: post.editorial } : {}),
      })
      setEditing(true)
    })
  }

  function save() {
    if (form.editorial) {
      setError('Atualize este documento pelo MCP editorial para preservar sua estrutura.')
      return
    }
    void run(async () => {
      await api.save(site, slug, { ...form, tags: form.tags.map(tag => tag.trim()).filter(Boolean) }, token)
      setEditing(true)
      setNotice('Rascunho salvo. Publique quando estiver pronto.')
      setList(await api.list(site, token, page))
    })
  }

  function validate() {
    const { editorial } = form
    if (!editorial) return
    void run(async () => {
      try {
        const { quality } = await api.validate(site, slug, editorial, token)
        if (!quality) throw new Error('A verificação de qualidade está indisponível.')
        setDiagnostic({ target: 'preview', report: quality })
      } catch (cause) {
        if (cause instanceof SessionExpiredError) throw cause
        setDiagnostic({ target: 'preview', error: cause instanceof Error ? cause.message : 'Tente verificar novamente.' })
      }
    })
  }

  function publish(postSlug: string, value: boolean) {
    void run(async () => {
      try {
        await api.publish(site, postSlug, value, token)
      } catch (cause) {
        const report = value && rejectedQuality(cause)
        if (!report) throw cause
        setDiagnostic({ target: 'card', slug: postSlug, report })
        return
      }
      setList(await api.list(site, token, page))
      setNotice(value ? 'Post publicado e disponível na API.' : 'Post retirado da API de leitura.')
    })
  }

  function upload(file?: File) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem deve ter no máximo 5 MB.')
      return
    }
    void run(async () => {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const result = await api.upload(site, base64, token)
      setForm(previous => ({ ...previous, coverImage: result.url }))
      setNotice('Imagem enviada. Salve para vincular a capa.')
    })
  }

  function clearSession() {
    setToken('')
    setSite('')
    setSites([])
    setList(emptyList())
    reset()
  }

  function expireSession(error: SessionExpiredError) {
    if (site && !form.editorial && (slug || form.title || form.excerpt || form.content || form.tags.length || form.coverImage))
      recovery.current = { site, slug, form, editing }
    clearSession()
    setError(recovery.current ? `${error.message} Para recuperar o texto, mantenha esta aba aberta sem recarregá-la.` : error.message)
  }

  function logout() {
    void run(async () => {
      try {
        await api.logout(token)
      } catch (cause) {
        // Mesmo se a sessão já expirou, sair explicitamente descarta a edição.
        if (!(cause instanceof SessionExpiredError)) throw cause
      } finally {
        recovery.current = null
        clearSession()
      }
    })
  }

  return {
    token, login, sites, site, updateSite, changeSite, list, page, setPage, slug, setSlug,
    form, setForm, editing, busy, error, notice, health, open, save, publish, upload, reset, logout, expireSession,
    validate, diagnostic,
  }
}
