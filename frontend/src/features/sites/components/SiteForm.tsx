import type { Site } from '../utils/types'

interface Props {
  site?: Site
  busy: boolean
  cancel?: () => void
  save: (values: { id: string; name: string }) => void
}

export function SiteForm({ site, busy, save, cancel }: Props) {
  return <form onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    save({ id: String(data.get('id')), name: String(data.get('name')) })
  }}>
    <label>Nome do site
      <input name="name" required maxLength={100} defaultValue={site?.name} disabled={busy} placeholder="Meu blog" />
    </label>
    <label>Identificador
      <input name="id" required maxLength={64} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={site?.id}
        readOnly={!!site} disabled={busy} placeholder="meu-blog" autoCapitalize="none" spellCheck={false}
        aria-describedby="site-id-hint" />
    </label>
    <p className="site-hint" id="site-id-hint">{site ? 'O identificador é permanente.' :
      'Use letras minúsculas sem acento, números e hífens. Este identificador permanente indica o destino das publicações pelo MCP.'}</p>
    {!site && <p>Ao cadastrar, você recebe o Client ID e o Client Secret do blog e um token separado para publicar pelo MCP.</p>}
    <div className="site-actions">
      {cancel && <button type="button" className="quiet" disabled={busy} onClick={cancel}>Cancelar</button>}
      <button disabled={busy}>{site ? 'Salvar alterações' : 'Cadastrar e gerar chaves'}</button>
    </div>
  </form>
}
