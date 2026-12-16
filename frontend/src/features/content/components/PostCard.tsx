import type { PostSummary } from '../utils/types'
import type { useContent } from '../hooks/useContent'
import { apiUrl } from '../../../common/http'
import { dateLabel } from '../utils/editorial'
import { QualityReport } from './QualityReport'

export function PostCard({ post, model }: { post: PostSummary; model: ReturnType<typeof useContent> }) {
  const image = post.media?.thumbnail ?? post.media?.cover
  const url = image?.url ?? post.coverImage
  const native = post.format && post.format !== 'markdown'
  const published = post.status === 'published'
  return <article className="post-card">
    <div className="post-meta">
      <span className={`badge ${post.status}`}>{published ? 'Publicado' : 'Rascunho'}</span>
      {post.editorialDate
        ? <time dateTime={post.editorialDate}>{dateLabel(post.editorialDate)}</time>
        : <time dateTime={post.updatedAt}>Atualizado em {new Date(post.updatedAt).toLocaleDateString('pt-BR')}</time>}
      {post.readingMinutes && <span>{post.readingMinutes} min de leitura</span>}
    </div>
    <div className="card-copy">
      {url && <img className="post-thumbnail" src={apiUrl + url} loading="lazy"
        alt={image?.decorative ? '' : image?.alt ?? ''} width={image?.width} height={image?.height} />}
      <div>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        <small>{post.format === 'pontok-radar-v1' ? 'Radar de RH' : '/' + post.slug}</small>
      </div>
    </div>
    <div className="post-actions">
      <button className="quiet" disabled={model.busy} onClick={() => model.open(post.slug)}>
        {native ? 'Ver prévia' : 'Editar'}
      </button>
      <button disabled={model.busy} onClick={() => model.publish(post.slug, !published)}>
        {published ? 'Retirar do ar' : 'Publicar'}
      </button>
    </div>
    {model.diagnostic?.target === 'card' && model.diagnostic.slug === post.slug &&
      <QualityReport report={model.diagnostic.report} blocked />}
  </article>
}
