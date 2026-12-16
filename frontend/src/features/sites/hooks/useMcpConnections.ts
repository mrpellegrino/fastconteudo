import { useCallback, useEffect, useRef, useState } from 'react'
import { SessionExpiredError } from '../../../common/http'
import { connectionsApi } from '../services/connectionsApi'
import type { Connection, ConnectionInput } from '../utils/types'
import type { ManagerProps } from './useSiteManager'

export interface ConnectionProps extends Pick<ManagerProps, 'token' | 'onSessionExpired'> {
  site: string
  busy: boolean
  run: (task: () => Promise<void>) => Promise<void>
}

type Invite = Awaited<ReturnType<typeof connectionsApi.create>>

export function useMcpConnections({ site, token, run, onSessionExpired }: ConnectionProps) {
  const [connections, setConnections] = useState<Connection[]>([])
  const [invite, setInvite] = useState<Invite>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const request = useRef<AbortController | null>(null)
  const cancel = useCallback(() => request.current?.abort(), [])

  const refresh = useCallback(async () => {
    cancel()
    const controller = new AbortController()
    request.current = controller
    try {
      const data = await connectionsApi.list(site, token, controller.signal)
      if (controller.signal.aborted) return
      setConnections(data)
      setError('')
      if (invite) {
        const status = data.find(item => item.id === invite.connection.id)?.status
        if (status !== 'pending') {
          setInvite(undefined)
          setNotice(status === 'active' ? 'A IA ativou o acesso. Confira o último uso na lista.' : 'O link de instalação não está mais disponível.')
        }
      }
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof SessionExpiredError) return onSessionExpired(cause)
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as conexões.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [cancel, invite, site, token, onSessionExpired])

  useEffect(() => {
    // Uma troca de tela no mesmo ciclo dispensa a consulta.
    const timer = window.setTimeout(refresh, 0)
    return () => {
      window.clearTimeout(timer)
      cancel()
    }
  }, [cancel, refresh])

  useEffect(() => {
    if (!invite) return
    const expiry = Date.parse(invite.connection.setupExpiresAt)
    const expired = () => {
      setInvite(undefined)
      setNotice('O link de instalação expirou. Gere outra instrução para conectar sua IA.')
    }
    const check = () => {
      if (Date.now() >= expiry) expired()
      else if (!document.hidden) void refresh()
    }
    const timeout = window.setTimeout(expired, Math.max(0, expiry - Date.now()))
    const interval = window.setInterval(check, 5000)
    window.addEventListener('focus', check)
    return () => {
      window.clearTimeout(timeout)
      window.clearInterval(interval)
      window.removeEventListener('focus', check)
    }
  }, [invite, refresh])

  function update(item: Connection) {
    // Não deixe que uma consulta iniciada antes da gravação reponha dados antigos.
    cancel()
    setConnections(previous => [item, ...previous.filter(entry => entry.id !== item.id)])
    setLoading(false)
  }

  function create(input: ConnectionInput) {
    void run(async () => {
      setNotice('')
      const result = await connectionsApi.create(site, input, token)
      update(result.connection)
      setInvite(result)
    })
  }

  function revoke(id: string) {
    void run(async () => {
      const connection = await connectionsApi.revoke(site, id, token)
      update(connection)
      if (id === invite?.connection.id) setInvite(undefined)
      setNotice('Acesso revogado. As outras conexões continuam funcionando.')
    })
  }

  function another() {
    setNotice('')
    setInvite(undefined)
  }

  function reload() {
    setLoading(true)
    void refresh()
  }

  return { connections, loading, error, notice, refresh: reload, create, invite, revoke, another }
}
