import { apiUrl } from '../../../common/http'
import type { EditorialBlock, EditorialImage } from '../utils/editorial'

export function Illustration({ image }: { image: EditorialImage }) {
  return <figure className="editorial-image">
    <img src={apiUrl + image.url} alt={image.decorative ? '' : image.alt} width={image.width} height={image.height} />
    {(image.caption || image.credit) && <figcaption>
      {image.caption}
      {image.credit && <small>Crédito · {image.credit}</small>}
    </figcaption>}
  </figure>
}

export function ArticleTable({ title, headers, rows, caption }: {
  title: string
  headers: string[]
  rows: string[][]
  caption?: string
}) {
  return <div className="article-table" tabIndex={0} role="region" aria-label={caption ?? title}>
    <table aria-label={caption ? undefined : title}>
      {caption && <caption>{caption}</caption>}
      <thead><tr>{headers.map((label, i) => <th scope="col" key={i}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(([label, ...values], i) => <tr key={i}>
        <th scope="row">{label}</th>
        {values.map((value, j) => <td key={j}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

export function Dialogue({ lines }: { lines: [string, string][] }) {
  return <figure className="conversation">
    <figcaption>Exemplo de conversa</figcaption>
    {lines.map(([speaker, line], i) => <p key={i}><strong>{speaker}</strong> {line}</p>)}
  </figure>
}

const tones = { info: 'Informação', warning: 'Atenção', tip: 'Dica' }

function ArticleBlock({ block, title }: { block: EditorialBlock; title: string }) {
  switch (block.type) {
    case 'paragraph':
      return <p>{block.text}</p>
    case 'heading':
      return <h3>{block.text}</h3>
    case 'callout':
      return <aside className={`callout callout-${block.tone}`}>
        <small>{tones[block.tone]}</small>
        <strong>{block.title}</strong>
        <p>{block.text}</p>
      </aside>
    case 'table':
      return <ArticleTable title={title} headers={block.headers} rows={block.rows} caption={block.caption} />
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return <List>{block.items.map((item, i) => <li key={i}>{item}</li>)}</List>
    }
    case 'quote':
      return <figure className="editorial-quote">
        <blockquote cite={block.source?.url}>{block.text}</blockquote>
        <figcaption>{block.author}
          {block.source && <> · <a href={block.source.url} target="_blank" rel="noreferrer">{block.source.label}</a></>}
        </figcaption>
      </figure>
    case 'dialogue':
      return <Dialogue lines={block.lines} />
    case 'faq':
      return <div className="editorial-faq">{block.items.map(({ question, answer }, i) =>
        <details key={i}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    case 'cta':
      return <p><a className="editorial-cta" href={block.url} target="_blank" rel="noreferrer">{block.label}</a></p>
    case 'image':
      return <Illustration image={block.image} />
  }
}

export function EditorialBlocks({ blocks, title }: { blocks?: EditorialBlock[]; title: string }) {
  return blocks?.map((block, i) => <ArticleBlock key={i} block={block} title={title} />)
}
