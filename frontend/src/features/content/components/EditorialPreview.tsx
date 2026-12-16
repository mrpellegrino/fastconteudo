import { useEffect, useRef } from 'react'
import { apiUrl } from '../../../common/http'
import { dateLabel, features } from '../utils/editorial'
import type {
  BiddingHandArticle, BiddingHandSection, Credit, EditorialImage, Feature,
  NativeEditorial, PontoKArticle, RadarEntry,
} from '../utils/editorial'
import './editorial.css'

const blog = 'https://www.pontok.app.br/blog/'

function FeatureLink({ feature }: { feature: Feature }) {
  const page = features[feature]
  return <a href={blog + page.slug + '/'} target="_blank" rel="noreferrer">{page.name} no PontoK</a>
}

function CreditLink({ credit }: { credit: Credit }) {
  return <a href={credit.url} target="_blank" rel="noreferrer">{credit.name}, {credit.role}</a>
}

function Illustration({ image }: { image: EditorialImage }) {
  return <figure className="editorial-image">
    <img src={apiUrl + image.url} alt={image.decorative ? '' : image.alt} width={image.width} height={image.height} />
    {(image.caption || image.credit) && <figcaption>
      {image.caption}
      {image.credit && <small>Crédito · {image.credit}</small>}
    </figcaption>}
  </figure>
}

function PontoKBody({ post }: { post: PontoKArticle }) {
  const product = post.scope === 'Produto'
  return <>
    <p className="byline">
      {post.author ? <CreditLink credit={post.author} /> : 'Equipe PontoK'}
      {post.legalReviewer && <> · Revisão jurídica por <CreditLink credit={post.legalReviewer} /></>}
      <br />{post.scope} · {post.place}
      <br />{post.published && <>Referência de {dateLabel(post.date)} · </>}
      Publicado em {dateLabel(post.published ?? post.date)} · Revisado em {dateLabel(post.reviewed)}
    </p>
    <p>{post.intro}</p>
    {post.sections.map((section, i) => <section key={i}>
      <h3>{section.title}</h3>
      {section.paragraphs.map((paragraph, j) => <p key={j}>{paragraph}</p>)}
    </section>)}
    <aside><h3>Um exemplo na prática</h3><p>{post.example}</p></aside>
    <h3>O que conferir no RH</h3>
    <ul>{post.checklist.map((item, i) => <li key={i}>{item}</li>)}</ul>
    <aside>
      <h3>{product ? 'Comece pelo PontoK' : 'Como o PontoK ajuda'}</h3>
      <p>{post.solution}</p>
      {product && <p>Os recursos disponíveis dependem do plano da empresa, da ativação do K e das permissões do seu perfil.</p>}
      <FeatureLink feature={post.seo.feature} />
    </aside>
    <h3>{product ? 'Acesso e suporte' : 'Fontes oficiais'}</h3>
    <ul>{post.sources.map((source, i) => <li key={i}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul>
    {post.reporting && <p>Reportagem de <a href={post.reporting.url} target="_blank" rel="noreferrer">{post.reporting.outlet}</a></p>}
    <h3>Continue lendo</h3>
    <ul>{post.seo.related.map(slug => <li key={slug}><a href={blog + slug + '/'} target="_blank" rel="noreferrer">{slug}</a></li>)}</ul>
    <details>
      <summary>Dados de busca e ordem no blog</summary>
      <p>{post.seo.query}</p>
      <p>Intenção · {post.seo.intent}</p>
      {post.featured && <p>Matéria em destaque</p>}
      {post.position !== undefined && <p>Posição · {post.position}</p>}
    </details>
  </>
}

function CommercialSection({ section }: { section: BiddingHandSection }) {
  const { table, source, dialogue, items, example } = section
  return <section>
    <h3>{section.title}</h3>
    {section.paragraphs?.map((text, i) => <p key={i}>{text}</p>)}
    {source && <p><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></p>}
    {items && <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>}
    {table && <div className="article-table" tabIndex={0} role="region" aria-label={section.title}>
      <table aria-label={section.title}>
        <thead><tr>{table[0].map((label, i) => <th scope="col" key={i}>{label}</th>)}</tr></thead>
        <tbody>{table.slice(1).map(([label, ...values], i) => <tr key={i}>
          <th scope="row">{label}</th>
          {values.map((value, j) => <td key={j}>{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {dialogue && <figure className="conversation">
      <figcaption>Exemplo de conversa</figcaption>
      {dialogue.map(([speaker, line], i) => <p key={i}><strong>{speaker}</strong> {line}</p>)}
    </figure>}
    {example && <figure className="conversation"><figcaption>Exemplo de mensagem</figcaption><blockquote>{example}</blockquote></figure>}
  </section>
}

function BiddingHandBody({ post }: { post: BiddingHandArticle }) {
  return <>
    <p className="byline">Publicado em {dateLabel(post.publishedAt)}</p>
    <p>{post.introduction}</p>
    {post.sections.map((section, i) => <CommercialSection key={i} section={section} />)}
    <h3>Por que isso é difícil na rotina?</h3>
    <p>{post.help.obstacle}</p>
    <aside>
      <h3>Como a BiddingHand pode ajudar</h3>
      <p>{post.help.solution}</p>
      <strong>Pedir diagnóstico</strong>
      <blockquote>Olá, BiddingHand! Li o artigo “{post.title}” e quero {post.help.goal}. Podemos conversar?</blockquote>
      {post.help.memory
        ? <a href="https://biddinghand.com.br/memoria-com-ia/" target="_blank" rel="noreferrer">Ver a memória com IA na prática</a>
        : <a href="https://biddinghand.com.br/#calculadora" target="_blank" rel="noreferrer">Calcular perdas</a>}
    </aside>
  </>
}

function RadarBody({ post }: { post: RadarEntry }) {
  return <>
    <p className="byline">{post.outlet} · {dateLabel(post.date)}</p>
    {post.quote && <blockquote cite={post.url}>“{post.quote}” <cite>— {post.speaker}</cite></blockquote>}
    <a href={post.url} target="_blank" rel="noreferrer">Ler original · {post.author}</a>
    <aside>
      <h3>Na prática com o PontoK</h3>
      <p>{post.solution}</p>
      <FeatureLink feature={post.feature} />
    </aside>
  </>
}

export function EditorialPreview({ editorial, reset, busy }: {
  editorial: NativeEditorial
  reset: () => void
  busy: boolean
}) {
  const preview = useRef<HTMLElement>(null)
  useEffect(() => {
    preview.current?.focus({ preventScroll: true })
    preview.current?.scrollIntoView({ block: 'start' })
  }, [editorial])
  const { media, document: post } = editorial
  return <article className="editor editorial-preview" ref={preview} tabIndex={-1} aria-label="Prévia editorial">
    <div className="section-heading">
      <span className="eyebrow">PRÉVIA EDITORIAL</span>
      <button type="button" className="quiet" disabled={busy} onClick={reset}>Novo post</button>
    </div>
    <p className="muted">Para editar este conteúdo, use o Codex com o formato original do blog.</p>
    <p className="byline">{'category' in post ? post.category : 'Radar de RH'}{'kind' in post && ' · ' + post.kind}</p>
    <h2>{post.title}</h2>
    <p className="deck">{post.summary}</p>
    {media && <Illustration image={media.cover} />}
    {editorial.format === 'pontok-v1' && <PontoKBody post={editorial.document} />}
    {editorial.format === 'biddinghand-v1' && <BiddingHandBody post={editorial.document} />}
    {editorial.format === 'pontok-radar-v1' && <RadarBody post={editorial.document} />}
    {media && <details>
      <summary>Imagens e textos alternativos</summary>
      {(['cover', 'thumbnail', 'social', 'original'] as const).map(kind => {
        const image = media[kind]
        if (!image) return null
        const label = { cover: 'Capa', thumbnail: 'Miniatura', social: 'Redes sociais', original: 'Original' }[kind]
        return <section key={kind}>
          <h3>{label} · {image.width} × {image.height} px</h3>
          {kind !== 'cover' && <Illustration image={image} />}
          <p>{image.decorative ? 'Imagem decorativa' : image.alt}</p>
          {image.sourceName && <p className="byline">{image.sourceName}</p>}
        </section>
      })}
    </details>}
    <a href="#biblioteca">Voltar à biblioteca</a>
  </article>
}
