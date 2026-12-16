# Publicar pelo Codex e consumir nos blogs

Experimente os exemplos de [Markdown](../exemplos/markdown.json), [PontoK](../exemplos/pontok.json), [Radar](../exemplos/radar.json) e [BiddingHand](../exemplos/biddinghand.json). Antes de enviar os dois artigos estruturados, [substitua os dados da capa pelo retorno do upload](../como-usar.md#imagens-e-legendas).

## Gravação por MCP

Configure o adaptador conforme o [README](../../README.md). Em `FASTCONTEUDO_TOKEN`, use o token MCP do site. Defina também `FASTCONTEUDO_SITE` com o ID para preencher automaticamente o campo `site` e recusar outros IDs. Use o mesmo par `site` + `slug` em todas as etapas. O slug aceita até 160 caracteres, com letras minúsculas ASCII e números em grupos separados por hífen. Para o Radar, atribua uma chave estável por URL de origem.

1. Consulte `list_posts({site, format, page})` e, para editar, leia a íntegra com `get_post({site, slug})`.
2. Coloque a imagem em `mcp/uploads/` ou no diretório absoluto de `FASTCONTEUDO_IMAGE_DIR`. Chame `upload_image({"site":"pontok","filename":"capa.webp"})` com o ID de destino e o nome simples do arquivo regular, sem links, até 200 caracteres. Alternativamente, troque `filename` por `base64` puro, até 7 milhões de caracteres. PNG, JPEG ou WebP de até 5 MiB. **A imagem fica pública no envio, inclusive em rascunhos.**
3. Envie `save_editorial_post({site, slug, format, document, media, sourceOrder})`. **Cada gravação substitui o documento inteiro e retira do ar a versão publicada.** O retorno é um resumo. Confira a íntegra com `get_post` e só execute `publish_post({site, slug})` quando autorizado. `unpublish_post` volta a rascunho.

Em `media.cover`, copie `url`, `width` e `height` devolvidos pelo upload. Inclua `decorative` e `alt` vazio para imagem decorativa ou descritivo para imagem informativa. Opcionais por imagem são `caption`, `credit` e `sourceName`. As variantes `thumbnail`, `social` e `original` seguem a mesma estrutura. O servidor confere arquivo, hash e dimensões. Apenas o Radar pode omitir `media`.

## Campos de document

Todos exigem `title` de até 200 caracteres e `summary` de até 500. Datas usam `AAAA-MM-DD`. Links externos exigem HTTPS sem credenciais. Artigos exigem ainda `slug` igual ao da chave, `category` e ao menos uma seção em `sections`.

Os sites novos aceitam os três formatos abaixo e Markdown. Use o ID cadastrado no campo `site` e mantenha o nome do formato em `format`. Os sites originais aceitam Markdown e seus respectivos formatos nativos.

| Site original e formato | Demais campos |
| --- | --- |
| `pontok` · `pontok-v1` | `scope`, `place`, `kind`, `date`, `reviewed`, `cover` (nome sem extensão), `intro`, `example`, `checklist[]`, `solution`, `sources[{label,url}]`, `seo{query,intent,feature,related}` com 2 ou 3 relacionados distintos. Seções com `title` e `paragraphs[]`. Opcionais incluem `published`, `featured`, `position`, `author`, `legalReviewer` e `reporting`. |
| `pontok` · `pontok-radar-v1` | `outlet`, `author`, `date`, `url`, `solution`, `feature`. Envie `quote` e `speaker` juntos ou omita ambos. O slug fica apenas na chave. |
| `biddinghand` · `biddinghand-v1` | `publishedAt`, `topic`, `introduction`, `help{obstacle,solution,goal,memory?}`. Cada seção exige `title` e conteúdo em `paragraphs[]`, `items[]`, `example`, `dialogue` (pares de interlocutor e fala) ou `table` (cabeçalho e linhas de mesma largura). Vincule a fonte à seção em `source{label,url}`. |

O MCP usa `POST /admin/media?site={site}` e `PUT /admin/posts/{site}/{slug}/editorial` com o token MCP do site no cabeçalho Bearer. Dados fora do [esquema](../../backend/src/modules/posts/presentation/dtos/editorial.dto.ts) geram HTTP 400. Trocar o formato da chave gera 409. O painel permite prévia, publicação e retirada. Edite os formatos acima pelo MCP. O editor simples e `save_post` atendem Markdown.

## Leitura autenticada e SSR

Os caminhos abaixo são relativos à URL base da sua instalação, por exemplo
`https://www.exemplo.com/fastconteudo/`. Para imagens e API, retire a barra
inicial do caminho recebido antes de usar `new URL(caminhoRelativo, base)`.
O servidor do blog usa `FASTCONTEUDO_URL`, `FASTCONTEUDO_CLIENT_ID` e
`FASTCONTEUDO_CLIENT_SECRET` para consultar posts com HTTP Basic. Mantenha o par
no servidor. O FastConteúdo identifica o site pelas credenciais. O filtro de
site é opcional na lista. Imagens em `/media/` dispensam autenticação.

- Liste publicados com `GET /api/v1/posts?site=pontok&format=pontok-v1&page=1&pageSize=20`. Separe o Radar pelo formato. Percorra `data` até `meta.total`, com até 100 itens por página. A ordem usa data editorial decrescente, `position`, `sourceOrder` e slug. Envie `sourceOrder` como índice original a partir de zero para desempate. Se omitido na edição, o valor anterior permanece.
- Busque `GET /api/v1/posts/{site}/{slug}` e passe `editorial.document` ao tema. Rascunhos e itens ausentes retornam 404. Resolva `editorial.media.cover.url` usando a base do serviço. O Markdown em `content` é uma representação parcial.
- Para dispensar deploy diário, adapte cada site para consultar e revalidar a API no servidor durante a requisição, inclusive metadados e sitemap. Preserve as URLs dos blogs. Veja o [exemplo de consulta autenticada](../api.md#consultar-posts-publicados).

## Ensaio local

Na raiz, com Node 24, dependências instaladas e Google Chrome, substitua os marcadores pelas mesmas duas raízes absolutas confiáveis em todos os comandos. Os testes usam dados temporários e verificam a persistência do acervo e as prévias a 320 px.

```sh
npm run build
node scripts/audit-editorial.mjs "<raiz do PontoK>" "<raiz de BIDDINGHAND/site>"
cd backend
node test/editorial-corpus.mjs "<raiz do PontoK>" "<raiz de BIDDINGHAND/site>"
cd ../frontend
node test/editorial-archive.mjs "<raiz do PontoK>" "<raiz de BIDDINGHAND/site>"
cd ..
```
