import { useEffect, useRef, useState } from 'react'
import { useMcpConnections } from '../hooks/useMcpConnections'
import type { ConnectionProps } from '../hooks/useMcpConnections'
import type { Connection, ConnectionInput } from '../utils/types'
import './connections.css'

const access = { read: 'Somente leitura', write: 'Edição e publicação' }
const status = { pending: 'Aguardando instalação', active: 'Ativa', expired: 'Expirada', revoked: 'Revogada' }

function dateTime(timestamp: string) {
  return new Date(timestamp).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

function ConnectForm({ busy, create }: { busy: boolean; create: (input: ConnectionInput) => void }) {
  return <form className="connection-form" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const days = Number(form.get('days'))
    create({
      name: String(form.get('name')).trim(),
      days: days === 90 || days === 365 ? days : 30,
      access: form.get('access') === 'write' ? 'write' : 'read',
    })
  }}>
    <p>Escolha o acesso e cole uma única instrução no chat da sua IA. Ela precisa poder configurar o MCP com Streamable HTTP e autenticação Bearer.</p>
    <div className="connection-fields">
      <label>Nome da conexão
        <input name="name" defaultValue="Minha IA" maxLength={60} required pattern=".*\S.*" autoComplete="off" disabled={busy} />
      </label>
      <label>Duração do acesso
        <select name="days" disabled={busy}>
          {[30, 90, 365].map(days => <option key={days} value={days}>{days} dias</option>)}
        </select>
      </label>
    </div>
    <fieldset disabled={busy}>
      <legend>Permissões neste site</legend>
      <label>
        <input type="radio" name="access" value="read" defaultChecked aria-label={access.read} />
        <span>{access.read}<small>Consultar posts e rascunhos, validar textos e ver prévias.</small></span>
      </label>
      <label>
        <input type="radio" name="access" value="write" aria-label={access.write} />
        <span>{access.write}<small>Também enviar imagens, editar, publicar e retirar posts do ar.</small></span>
      </label>
    </fieldset>
    <div className="connection-actions">
      <small>Link privado de uso único, válido por 15 minutos.</small>
      <button disabled={busy}>Gerar instrução</button>
    </div>
  </form>
}

function Instruction({ connection, url, busy, another }: {
  connection: Connection
  url: string
  busy: boolean
  another: () => void
}) {
  const [visible, setVisible] = useState(false)
  const [feedback, setFeedback] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const prompt = [
    `Conecte o FastConteúdo do site "${connection.site}" à minha IA neste aplicativo. Siga as instruções privadas deste link. Preserve o trecho após # para ativar o acesso e mantenha o link e as credenciais em segredo.`,
    url,
    'Preserve as demais conexões. Confirme o site com get_site_config sem salvar nem publicar nada. Informe o resultado sem exibir credenciais.',
  ].join('\n\n')

  useEffect(() => { if (visible) field.current?.select() }, [visible])

  async function copy() {
    if (Date.now() >= Date.parse(connection.setupExpiresAt)) return
    try {
      await navigator.clipboard.writeText(prompt)
      setVisible(false)
      setFeedback('Instrução copiada. Cole agora no chat privado da sua IA.')
    } catch {
      setVisible(true)
      setFeedback('Copie manualmente todo o texto selecionado, incluindo o trecho após #.')
    }
  }

  return <section className="connection-invite site-feed">
    <h3>Instrução pronta para {connection.name}</h3>
    <p>{access[connection.access]} · Acesso até {dateTime(connection.expiresAt)}</p>
    <p>Compartilhe apenas com a IA escolhida. O link vale para uma instalação até <strong>{dateTime(connection.setupExpiresAt)}</strong>. Ao fechar esta tela, a instrução não poderá ser copiada novamente.</p>
    <div className="site-actions">
      <button disabled={busy} onClick={copy}>Copiar para a IA</button>
      <button className="quiet" aria-expanded={visible} onClick={() => setVisible(!visible)}>
        {visible ? 'Ocultar' : 'Mostrar'} instrução
      </button>
    </div>
    {feedback && <p role="status">{feedback}</p>}
    {visible && <textarea readOnly rows={7} ref={field} aria-label="Instrução privada" value={prompt}
      spellCheck={false} autoComplete="off" onFocus={event => event.currentTarget.select()} />}
    <button className="quiet" disabled={busy} onClick={another}>Conectar outra IA</button>
  </section>
}

function ConnectionRow({ item, busy, revoke }: { item: Connection; busy: boolean; revoke: (id: string) => void }) {
  const [confirm, setConfirm] = useState(false)
  const available = item.status === 'pending' || item.status === 'active'
  return <li className="site-access">
    <div>
      <h3>{item.name} <span className={item.status === 'active' ? 'badge published' : 'badge'}>{status[item.status]}</span></h3>
      <p>{access[item.access]} · {item.status === 'pending'
        ? 'Instalar até ' + dateTime(item.setupExpiresAt)
        : item.revokedAt ? 'Revogada em ' + dateTime(item.revokedAt) : 'Acesso até ' + dateTime(item.expiresAt)}</p>
      <p>Último uso · {item.lastUsedAt ? dateTime(item.lastUsedAt) : 'Ainda sem uso'}</p>
    </div>
    {available && (confirm
      ? <div className="confirm-connection">
          <p>Revogar “{item.name}”? O link e o acesso desta IA deixarão de funcionar imediatamente.</p>
          <div className="site-actions">
            <button disabled={busy} className="quiet" onClick={() => setConfirm(false)}>Cancelar</button>
            <button disabled={busy} className="site-danger" onClick={() => revoke(item.id)}>Confirmar revogação</button>
          </div>
        </div>
      : <button disabled={busy} className="site-danger" onClick={() => setConfirm(true)}>Revogar acesso</button>)}
  </li>
}

export function McpConnections(props: ConnectionProps) {
  const model = useMcpConnections(props)
  return <div className="connections">
    {model.notice && <div className="alert" role="status">{model.notice}</div>}
    {model.invite
      ? <Instruction {...model.invite} another={model.another} busy={props.busy} />
      : <ConnectForm busy={props.busy} create={model.create} />}
    <div className="connection-actions">
      <h3>Conexões do site</h3>
      <button className="quiet" disabled={props.busy || model.loading} onClick={() => model.refresh()}>
        {model.loading ? 'Atualizando…' : 'Atualizar'}
      </button>
    </div>
    {model.error && <p className="alert error" role="alert">{model.error}</p>}
    {!model.loading && !model.connections.length && !model.error && <p>Nenhuma IA conectada a este site.</p>}
    <ul aria-label="Conexões do site">
      {model.connections.map(item => <ConnectionRow key={item.id} item={item} busy={props.busy} revoke={model.revoke} />)}
    </ul>
  </div>
}
