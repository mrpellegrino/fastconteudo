import { useRef, useState } from 'react'
import { SessionExpiredError } from '../../../common/http'
import { sitesApi } from '../services/sitesApi'
import { actionLabel } from '../utils/sites'
import type { Action, Credential, IssueResult, ManagerView, Site } from '../utils/types'

export interface ManagerProps {
  initialMode: 'manage' | 'connect'
  token: string
  sites: Site[]
  current: string
  onUpdate: (site: Site) => void
  onSessionExpired: (error: SessionExpiredError) => void
  onClose: () => void
}

export function useSiteManager({ initialMode, token, sites, current, onUpdate, onSessionExpired }: ManagerProps) {
  const [id, setId] = useState(current)
  const [view, setView] = useState<ManagerView>({ mode: current ? initialMode : 'create' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const pending = useRef(false)
  const site = sites.find(item => item.id === id)

  function show(next: ManagerView, message = '') {
    setError('')
    setNotice(message)
    setView(next)
  }

  function select(value: string) {
    setId(value)
    show({ mode: view.mode === 'connect' ? 'connect' : 'manage' })
  }

  async function run(task: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await task()
    } catch (cause) {
      if (cause instanceof SessionExpiredError) return onSessionExpired(cause)
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a operação.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function issued(result: IssueResult) {
    // A lista recebe apenas metadados. Os valores duram até fechar esta etapa.
    onUpdate(result.site)
    setId(result.site.id)
    show({ mode: 'issued', issued: result })
  }

  function save(values: { id: string; name: string }) {
    void run(async () => {
      const name = values.name.trim()
      if (!name) throw new Error('Informe o nome do site.')
      if (view.mode === 'create') issued(await sitesApi.create({ id: values.id, name, origins: [] }, token))
      else if (view.mode === 'edit' && site) {
        onUpdate(await sitesApi.update({ id: site.id, name, origins: site.origins }, token))
        show({ mode: 'manage' }, 'Dados do site atualizados.')
      }
    })
  }

  function ask(action: Action, key: Credential) {
    if (site) show({ mode: 'confirm', action, key, label: actionLabel(site, action, key) })
  }

  function confirm() {
    if (!site || view.mode !== 'confirm') return
    void run(async () => {
      const result = await sitesApi.changeKeys(site.id, view.action, view.key, token)
      if (view.action === 'rotate') issued(result)
      else {
        onUpdate(result.site)
        show({ mode: 'manage' }, 'Acesso revogado.')
      }
    })
  }

  return { site, view, busy, error, notice, show, select, save, ask, confirm, run }
}
