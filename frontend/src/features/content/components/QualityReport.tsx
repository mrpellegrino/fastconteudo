import type { EditorialQuality } from '../utils/types'

function fieldName(path: (string | number)[]) {
  return path.map((key, index) =>
    typeof key === 'number' ? `[${key}]` : `${index ? '.' : ''}${key}`,
  ).join('')
}

export function QualityReport({ report, blocked }: { report: EditorialQuality; blocked?: boolean }) {
  const { issues, metrics, canPublish } = report
  const title = blocked ? 'Publicação bloqueada. O rascunho foi mantido.'
    : canPublish ? 'Sem impedimentos para publicar' : 'Corrija antes de publicar'
  return <section className="quality-report" aria-label="Qualidade editorial" role={blocked ? 'alert' : 'status'}>
    <strong>{title}</strong>
    <div className="quality-metrics">
      {metrics.words} {metrics.words === 1 ? 'palavra' : 'palavras'} · {metrics.sections} {metrics.sections === 1 ? 'seção' : 'seções'}<br />
      Título com {metrics.titleChars} caracteres · Resumo com {metrics.summaryChars} caracteres
    </div>
    {!!issues.length && <ul>
      {issues.map(({ severity, code, path, message, actual, expected, fix }, index) => <li key={index}>
        <div className="quality-field">
          <strong className={severity === 'error' ? 'error' : 'warning'}>{severity === 'error' ? 'Erro' : 'Aviso'}</strong>
          <code>{fieldName(path) || code}</code>
        </div>
        <div>{message}</div>
        {actual !== undefined && expected !== undefined &&
          <div className="quality-metrics">Atual · {actual} &nbsp; Esperado · {expected}</div>}
        <div>{fix}</div>
      </li>)}
    </ul>}
  </section>
}
