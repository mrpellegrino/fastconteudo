import { useEffect, useRef, useState } from 'react'
import { sitesApi } from '../../sites/services/sitesApi'
import type { Site } from '../../sites/utils/types'
import { api } from '../services/api'
import { emptyPost } from '../utils/types'
import type { PostInput, PostList } from '../utils/types'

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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [health, setHealth] = useState('Conectando…')
  const pending = useRef(false)
  const page = list.meta.page

  useEffect(() => {
    void api.health().then(() => setHealth('Serviço disponível')).catch(() => setHealth('Serviço indisponível'))
  }, [])

  function reset() {
    setSlug('')
    setForm(emptyPost())
    setEditing(false)
    setNotice('')
    setError('')
  }

  // Uma operação termina antes de trocar o site, inclusive durante a leitura de arquivos.
  async function run(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a operação.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function login(key: string) {
    void run(async () => {
      const { data } = await sitesApi.list(key)
      const first = data.find(item => item.id === 'pontok') ?? data[0]
      setToken(key)
      setSites(data)
      setSite(first?.id ?? '')
      if (first) setList(await api.list(first.id, key))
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

  function publish(postSlug: string, value: boolean) {
    void run(async () => {
      await api.publish(site, postSlug, value, token)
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

  function logout() {
    setToken('')
    setSite('')
    setSites([])
    setList(emptyList())
    reset()
  }

  return {
    token, login, sites, site, updateSite, changeSite, list, page, setPage, slug, setSlug,
    form, setForm, editing, busy, error, notice, health, open, save, publish, upload, reset, logout,
  }
}
