// Node.js 24 · node --env-file=.env.blog docs/exemplos/blog.mjs
import { createServer } from 'node:http'

const {
  FASTCONTEUDO_URL: endereco,
  FASTCONTEUDO_CLIENT_ID: clientId,
  FASTCONTEUDO_CLIENT_SECRET: clientSecret,
} = process.env
if (!clientId?.trim() || !clientSecret?.trim()) {
  throw Error('Configure FASTCONTEUDO_CLIENT_ID e FASTCONTEUDO_CLIENT_SECRET no servidor do blog.')
}
const authorization = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`, 'utf8').toString('base64')
if (!URL.canParse(endereco)) throw Error('Confira a URL base da API.')
const base = new URL(endereco)
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)
if (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) {
  throw Error('Use HTTPS fora do computador local.')
}
if (base.username || base.password || base.search || base.hash) {
  throw Error('Informe a URL base sem parâmetros nem credenciais.')
}
if (!base.pathname.endsWith('/')) base.pathname += '/'

// O exemplo mostra texto puro. Nunca injete o corpo de um post como HTML.
function texto(valor) {
  return String(valor ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function imagem(post) {
  const capa = post.editorial?.media?.cover
  const caminho = capa?.url ?? post.coverImage
  if (!/^\/media\/[a-f0-9]{64}\.(webp|png|jpg)$/.test(caminho)) return ''
  // Remover a primeira barra mantém /fastconteudo/ se o serviço usa esse prefixo.
  const url = new URL(caminho.slice(1), base)
  const legenda = [capa?.caption, capa?.credit].filter(Boolean).map(texto).join(' · ')
  return `<figure><img src="${texto(url.href)}" alt="${texto(capa?.alt)}">
    <figcaption>${legenda}</figcaption></figure>`
}

function pagina(res, status, titulo, conteudo) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  })
  res.end(`<!doctype html><html lang="pt-BR"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${texto(titulo)}</title>
    <style>
      body{max-width:44rem;margin:6vh auto;padding:0 1.3rem;background:#f6f5f0;
        color:#213d32;font:1.08rem/1.65 system-ui;overflow-wrap:anywhere}
      h1,h2{font-family:Georgia,serif;line-height:1.2}a{color:#175640}
      article{padding:1rem 0;border-top:1px solid #c8d6c9}
      figure{margin:1rem 0}img{max-width:100%;border-radius:.75rem}
      figcaption,small{font-size:.88rem}pre{white-space:pre-wrap;font:inherit}
      nav{display:flex;gap:2rem}
    </style>
    <main><a href="/">FastConteúdo</a>
    <h1>${texto(titulo)}</h1>${conteudo}</main></html>`)
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1:3412')
    const artigo = url.pathname.match(/^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/)
    if (!artigo && url.pathname !== '/') return pagina(res, 404, 'Página inexistente', '')
    const numero = Number(url.searchParams.get('page') ?? '1')
    if (!Number.isSafeInteger(numero) || numero < 1) return pagina(res, 400, 'Página inválida', '')

    const caminho = artigo
      ? `api/v1/posts/${artigo[1]}/${artigo[2]}`
      : `api/v1/posts?page=${numero}&pageSize=10`
    const resposta = await fetch(new URL(caminho, base), {
      headers: { Authorization: authorization },
      redirect: 'error', signal: AbortSignal.timeout(5000), cache: 'no-store',
    })
    if (resposta.status === 404 && artigo) return pagina(res, 404, 'Post indisponível', '')
    if (!resposta.ok) throw Error('Resposta inválida da API')
    const resultado = await resposta.json()

    if (artigo) {
      const post = resultado
      return pagina(res, 200, post.title, `<p>${texto(post.excerpt)}</p>${imagem(post)}
        <article><pre>${texto(post.content)}</pre></article><a href="/">Voltar à lista</a>`)
    }

    const { data, meta } = resultado
    const lista = data.map(post => `<article>
      <h2><a href="/blog/${encodeURIComponent(post.site)}/${encodeURIComponent(post.slug)}/">${texto(post.title)}</a></h2>
      <p>${texto(post.excerpt)}</p></article>`).join('')
    const anterior = numero > 1 ? `<a href="/?page=${numero - 1}">Anterior</a>` : ''
    const proxima = numero * meta.pageSize < meta.total ? `<a href="/?page=${numero + 1}">Próxima</a>` : ''
    pagina(res, 200, 'Publicações', (lista || '<p>Nenhum post publicado nesta página.</p>') +
      `<nav>${anterior}${proxima}</nav>`)
  } catch {
    pagina(res, 503, 'Conteúdo indisponível', '<p>Confira a URL e se a API está no ar.</p>')
  }
}).listen(3412, '127.0.0.1', () => console.log(`Blog local · http://127.0.0.1:3412/`))
