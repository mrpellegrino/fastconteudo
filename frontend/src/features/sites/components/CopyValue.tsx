import { useState } from 'react'

export function CopyValue({ name, value, hidden = false }: { name: string; value: string; hidden?: boolean }) {
  const [visible, setVisible] = useState(!hidden)
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setMessage('Cópia concluída.')
    } catch {
      setMessage(visible ? 'Selecione o valor e copie manualmente.' : 'Use Mostrar e copie o valor manualmente.')
    }
  }

  return <div className="site-copy">
    <label>{name}
      <input readOnly value={value} type={visible ? 'text' : 'password'} spellCheck={false} autoComplete="off"
        onFocus={event => event.currentTarget.select()} />
    </label>
    <div className="site-actions">
      {hidden && <button className="quiet" onClick={() => setVisible(!visible)}>{visible ? 'Ocultar' : 'Mostrar'} {name}</button>}
      <button className="quiet" onClick={copy}>Copiar {name}</button>
    </div>
    {message && <small role="status">{message}</small>}
  </div>
}
