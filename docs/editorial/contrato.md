# Publicar pelo Codex e consumir nos blogs

Os exemplos de [Markdown](../exemplos/markdown.json), [PontoK](../exemplos/pontok.json), [Radar](../exemplos/radar.json) e [BiddingHand](../exemplos/biddinghand.json) mostram a estrutura dos dados. São modelos fictícios e abreviados. Para publicar, adapte o conteúdo, substitua os links de exemplo por fontes e destinos verificados, confira os relacionados e [envie as imagens](../como-usar.md#imagens-e-legendas).

[Fluxo do agente](#gravação-por-mcp) · [Regras por formato](#regras-de-qualidade) · [Exemplo de correção](#corrigir-uma-proposta-pelo-mcp) · [Campos](#campos-de-document) · [Blocos](#blocos-dos-artigos)

## Gravação por MCP

Para conexão remota, use [Conectar minha IA](../como-usar.md#conectar-minha-ia). Para stdio, configure o adaptador conforme o [README](../../README.md). Em `FASTCONTEUDO_TOKEN`, use o token MCP do site. Defina também `FASTCONTEUDO_SITE` com o ID para preencher automaticamente o campo `site` e recusar outros IDs. Use o mesmo par `site` + `slug` em todas as etapas. O slug aceita até 160 caracteres, com letras minúsculas ASCII e números em grupos separados por hífen. Para o Radar, atribua uma chave estável por URL de origem.

1. **Descubra o formato.** Comece com `get_site_config`. Passe `site` e `format` a `get_editorial_guidelines` e `get_post_template`. Nos formatos estruturados, ambos devolvem `qualityRules` com os critérios vigentes da API. O segundo também traz `template` e `schema`. Para os artigos, consulte `get_available_blocks` e `get_block_schema`.
2. **Confira o acervo.** Percorra `list_posts` até `meta.total` e consulte `get_post` pelo site e slug. Só HTTP 404 indica ausência. Ao editar, preserve os campos de `editorial` e guarde o `updatedAt` lido.
3. **Envie a mídia autorizada.** Na conexão remota com edição, use `upload_image` com o campo `base64`. No adaptador local, coloque o arquivo em `mcp/uploads/` ou no diretório absoluto de `FASTCONTEUDO_IMAGE_DIR`. Chame `upload_image({"site":"pontok","filename":"capa.webp"})` com o ID de destino e um nome simples de até 200 caracteres, sem links. Outra opção é substituir `filename` por `base64` puro de até 7 milhões de caracteres. **A imagem fica pública no envio, inclusive em rascunhos.**
4. **Valide e revise.** Passe a proposta completa a `validate_post` com `site`, `slug`, `format`, `document`, `media` quando houver e, se aplicável, `sourceOrder`. [Corrija as pendências](#corrigir-uma-proposta-pelo-mcp) e confira a mesma proposta em `preview_post`. As duas ferramentas trabalham sem gravar. A prévia inclui o texto e a estrutura.
5. **Escolha a operação autorizada.** Para rascunhos, use `save_editorial_post` com `expectedVersion: "new"` na criação ou o `updatedAt` lido na edição. Releia com `get_post` e confira o conteúdo. Para publicar, use `publish_post` com `site`, `slug` e o `updatedAt` do rascunho conferido em `expectedVersion`. A retirada via `unpublish_post` também aceita a versão conferida.

**Para corrigir uma página no ar**, use `publish_revision` na etapa 5 com a proposta completa e `expectedVersion` igual ao `updatedAt` original. A troca autorizada mantém a página disponível e preserva `publishedAt`. Releia com `get_post`. Usar `save_editorial_post` sobre uma publicação substitui a íntegra e retira a página do ar quando a gravação é aceita.

## Regras de qualidade

A tabela resume as regras dos formatos estruturados. Consulte `qualityRules` na sua instalação antes de escrever. `wordCount` informa quais partes entram na contagem de cada formato. O Markdown simples usa `save_post` e segue os [limites próprios do editor](../api.md#exemplo-de-rascunho).

| Formato | Texto para publicar | Capa em `media.cover` | Avisos que permitem publicar |
| --- | --- | --- | --- |
| `pontok-v1` | Título de 20 a 100 caracteres, resumo de 60 a 240, ao menos 300 palavras e 2 seções | WebP 3:2, mínimo de 756 × 504 px | Mais de 700 palavras ou largura abaixo dos 1.200 px recomendados. Prefira 1.200 × 800 px |
| `biddinghand-v1` | Título de 20 a 100 caracteres, resumo de 60 a 240, 750 a 950 palavras e 6 a 8 seções | WebP 16:9, mínimo de 832 × 466 px. Prefira 832 × 468 px | Há exemplo ou lista, mas falta uma tabela ou um diálogo |
| `pontok-radar-v1` | Título de 12 a 200 caracteres, resumo de 50 a 500 e `solution` com ao menos 30. Sem mínimo de palavras ou seções | Opcional | Resumo acima de 320 caracteres |

- **PontoK.** Em `seo.related` use dois ou três slugs distintos de outras matérias `pontok-v1` publicadas no mesmo site. Para a primeira, envie `[]`. Se houver apenas uma outra publicada, use o slug dela. Só uma pode ter `featured: true`.
- **BiddingHand.** Inclua `source` com `label` e `url` HTTPS em pelo menos uma seção. Acrescente um recurso prático em `example`, `items`, `table` ou `dialogue` ou um bloco `list`, `table` ou `dialogue`.
- **Texto e fontes.** Use títulos de seção distintos e evite repetir o título, o resumo e parágrafos longos no mesmo documento. A validação procura repetições, preenchimento e marcadores como `Lorem ipsum`. Links de exemplo como `example.org`, `example.com` e `example.net` bloqueiam a publicação, inclusive em blocos.
- **Arquivos.** O upload aceita PNG, JPEG ou WebP estático de até 5 MiB e 25 megapixels. O backend usa `sharp` para decodificar o arquivo e verifica o hash e as dimensões ao conferir a referência. O original é preservado. Imagens internas, variantes `thumbnail`, `social` e `original` e a capa opcional do Radar precisam de pelo menos 320 × 180 px para publicar.
- **Capas dos artigos.** A proporção aceita desvio relativo de até 1%. O mesmo arquivo de capa de outro post publicado no site gera erro. A comparação usa o endereço baseado no SHA-256 dos bytes. Reexportar uma foto pode mudar o hash sem mudar o conteúdo visual.
- **Descrição.** Copie `url`, `width` e `height` do upload em cada imagem. Para imagem informativa, use `decorative: false` e um `alt` específico de pelo menos 8 caracteres. Para imagem apenas decorativa, use `decorative: true` e `alt: ""`. Inclua `caption`, `credit` e `sourceName` quando disponíveis.

Confira a veracidade dos fatos e a pertinência das fontes. Revise também os direitos de uso, a originalidade visual, a estética, a nitidez e o recorte de cada imagem. A validação automática não verifica esses aspectos.

## Corrigir uma proposta pelo MCP

Suponha que uma matéria do PontoK tenha o título “Escala” e uma capa quadrada. Com a estrutura correta, `validate_post` consegue avaliar a proposta. O trecho abaixo ilustra o relatório devolvido à IA.

```json
{
  "valid": false,
  "canPublish": false,
  "quality": {
    "canPublish": false,
    "metrics": { "words": 360, "sections": 2, "titleChars": 6, "summaryChars": 96 },
    "issues": [
      {
        "severity": "error",
        "code": "title_short",
        "path": ["document", "title"],
        "message": "Título em caracteres abaixo do mínimo.",
        "actual": 6,
        "expected": 20,
        "fix": "Explicite o tema e o benefício para o leitor. Faltam pelo menos 14."
      },
      {
        "severity": "error",
        "code": "cover_ratio",
        "path": ["media", "cover"],
        "message": "A proporção da capa não corresponde ao blog.",
        "actual": "1200×1200",
        "expected": "3:2",
        "fix": "Recorte o original sem distorção para 1200×800 e envie o WebP novamente."
      }
    ]
  },
  "nextStep": "Proposta com pendências. Nenhum dado foi gravado. Não publique. Para cada item de quality.issues com severity=\"error\", siga fix no campo indicado por path. Revise os avisos. Repita validate_post e preview_post com a proposta completa até canPublish=true."
}
```

1. Localize cada campo pelo `path`. Os índices começam em zero. Compare `actual` com `expected` quando presentes e siga `fix`. No exemplo, troque `document.title` por “Quem abre a oficina depois da troca de turnos?” se a matéria responder a essa pergunta.
2. Recorte a capa original em 3:2, confira o enquadramento e envie o WebP com `upload_image`. Atualize os três valores de `media.cover` com o retorno. Alterar só os números no JSON gera divergência com o arquivo.
3. Repita `validate_post` e `preview_post` com a íntegra. Se faltarem palavras, aprofunde a resposta com passos, exemplos e fontes úteis. Evite repetições para completar a contagem. Se faltar uma fonte ou imagem adequada, informe a pendência ao responsável.
4. **Publique somente com autorização e `canPublish: true`.** Cada `error` bloqueia a publicação. Revise as recomendações com `severity: "warning"` e os avisos de estado em `warnings`. No painel, confira o relatório em [Ver prévia → Verificar qualidade](../como-usar.md#verificar-a-qualidade-no-painel).

### O que ficou salvo

| Retorno da API | Efeito e próxima ação |
| --- | --- |
| HTTP 200 em validação ou prévia | Nenhum post gravado. Leia `canPublish` mesmo quando a ferramenta conclui com sucesso. |
| HTTP 200 ao criar ou editar rascunho estruturado | A gravação pode ter pendências. Releia com `get_post`, corrija e salve com o `updatedAt` conferido antes de publicar. |
| HTTP 400 | Corrija a estrutura, o slug ou o arquivo apontado pela mensagem. Uma tabela com linha incompleta ou uma imagem com dimensão declarada incorreta impede até o rascunho. |
| HTTP 409 | Releia o post, confira o formato, o estado e a versão. Compare as alterações antes de tentar de novo. |
| HTTP 422 | A API recusou `publish_post`, `publish_revision` ou uma gravação sobre um post publicado. O conteúdo salvo e o estado anterior foram preservados. Corrija todos os erros e valide novamente. |

O MCP inclui `nextStep` quando `canPublish` é falso. Um bloqueio HTTP 422 retorna `isError: true` com o relatório em `structuredContent` e em JSON em `content[0].text`. A API reavalia as regras no momento de publicar. Uma nova publicação pode, por exemplo, ter ocupado o destaque desde a prévia. A verificação não altera o acervo já publicado.

## Campos de document

Para salvar um rascunho, o esquema exige `title` de até 200 caracteres e `summary` de até 500. Datas usam `AAAA-MM-DD`. Links externos exigem HTTPS sem credenciais. Artigos exigem ainda `slug` igual ao da chave, `category` e ao menos uma seção em `sections`. Para publicar, valem também as [regras de qualidade](#regras-de-qualidade).

Os sites novos aceitam os três formatos abaixo e Markdown. Use o ID cadastrado no campo `site` e mantenha o nome do formato em `format`. Os temas atuais do PontoK e da BiddingHand exibem apenas os formatos nativos abaixo. O Markdown é útil para o blog de demonstração e consumidores compatíveis.

| Site original e formato | Demais campos |
| --- | --- |
| `pontok` · `pontok-v1` | `scope`, `place`, `kind`, `date`, `reviewed`, `cover` (nome sem extensão), `intro`, `example`, `checklist[]`, `solution`, `sources[{label,url}]`, `seo{query,intent,feature,related}` com relacionados conforme o acervo. Seções com `title`, `paragraphs[]` e `blocks[]` opcional. Opcionais incluem `published`, `featured`, `position`, `author`, `legalReviewer` e `reporting`. |
| `pontok` · `pontok-radar-v1` | `outlet`, `author`, `date`, `url`, `solution`, `feature`. Envie `quote` e `speaker` juntos ou omita ambos. O slug fica apenas na chave. |
| `biddinghand` · `biddinghand-v1` | `publishedAt`, `topic`, `introduction`, `help{obstacle,solution,goal,memory?}`. Cada seção exige `title` e conteúdo em `paragraphs[]`, `items[]`, `example`, `dialogue` (pares de interlocutor e fala), `table` (cabeçalho e linhas de mesma largura) ou `blocks[]`. Vincule a fonte à seção em `source{label,url}`. |

O MCP usa `POST /admin/media?site={site}` e `PUT /admin/posts/{site}/{slug}/editorial` com o token MCP do site no cabeçalho Bearer. Dados fora do [esquema](../../backend/src/modules/posts/presentation/dtos/editorial.dto.ts) geram HTTP 400. Trocar o formato da chave gera 409. O painel permite prévia, publicação e retirada. Edite os formatos acima pelo MCP. O editor simples e `save_post` atendem Markdown.

## Blocos dos artigos

A IA conhece os dez tipos pelo MCP. Exemplos de chamadas de leitura para o PontoK em notação de ferramenta e argumentos JSON.

```text
get_available_blocks({"site":"pontok","format":"pontok-v1"})
get_block_schema({"site":"pontok","format":"pontok-v1","type":"callout"})
get_block_schema({"site":"pontok","format":"pontok-v1","type":"table"})
```

Cada consulta de bloco devolve `path`, `schema`, `example` e instruções. Para a BiddingHand, use `biddinghand` e `biddinghand-v1`. Abaixo está uma seção de exemplo para inserir no array `document.sections` da proposta completa.

```json
{
  "title": "Quem recebe a entrega?",
  "paragraphs": ["O fornecedor mudou o horário para terça-feira."],
  "blocks": [
    {
      "type": "callout",
      "tone": "warning",
      "title": "Antes de confirmar",
      "text": "Confira quem terá a chave da oficina no início do turno."
    },
    {
      "type": "table",
      "caption": "Horários de terça-feira",
      "headers": ["Atividade", "Início"],
      "rows": [["Abertura", "8h30"], ["Entrega", "8h45"]]
    }
  ]
}
```

Os blocos vêm **após os campos nativos da seção**, na ordem do array. Omita `blocks` se estiver vazio. O limite é 60 por seção. O PontoK mantém pelo menos um parágrafo nativo por seção. Na BiddingHand, uma seção pode usar apenas `title` e `blocks`. Os campos antigos, como a matriz `section.table`, continuam válidos. No PontoK, `featured` escolhe a matéria de destaque do blog e `callout` realça uma passagem. Radar e Markdown não têm esses blocos.

| Tipo | Campos e limites |
| --- | --- |
| `paragraph` | `text` com o parágrafo |
| `heading` | `text` para o intertítulo H3 |
| `callout` | `title`, `text` e `tone` entre `info`, `tip` e `warning` |
| `table` | `headers` com 1 a 16 colunas e `rows` com 1 a 100 linhas de mesma largura, células em texto e `caption` opcional |
| `list` | `items` com textos e `ordered` opcional para numerar |
| `quote` | `text`, `author` e opcionalmente `source` com `label` e `url` HTTPS |
| `dialogue` | `lines` com pares de interlocutor e fala |
| `faq` | `items` com até 20 pares de `question` e `answer` |
| `cta` | `label` e `url` HTTPS sem credenciais |
| `image` | `image` com a estrutura de `media.cover`. Até 12 imagens internas por artigo |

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
