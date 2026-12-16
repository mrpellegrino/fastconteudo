# Usar o MCP do FastConteúdo

Esta referência descreve o fluxo da integração. Siga os esquemas, as ferramentas e os limites retornados pela instalação conectada. Se o MCP não estiver disponível, produza o pacote local. Para conectar, use a instrução do painel **Conectar minha IA** do site correto. Não solicite tokens no chat.

## Descoberta antes de produzir

1. Execute `get_site_config` na conexão destinada ao blog. Confirme `site`, `access`, `formats`, `defaultFormat`, `integration` e `workflow`. Se o destino for ambíguo, prossiga localmente e esclareça só a escolha necessária antes de escrever no CMS. O nicho orienta a pauta, enquanto a conexão e o site identificam o acervo. Não mude de conta para contornar permissões.
2. Confira o que o tema renderiza usando a integração e posts de referência. Um formato disponível na API pode não aparecer no blog. Para `site` e `format` escolhidos, chame `get_editorial_guidelines` e `get_post_template`. Leia `schema` e `qualityRules` quando houver. O modelo é fictício. Não publique seus dados de exemplo.
3. Percorra `list_posts` do site, começando na página 1 até cobrir `meta.total`, incluindo rascunhos. Use `get_post` com `site` e `slug` para examinar correspondências e verificar a chave pretendida. Apenas 404 nessa consulta indica ausência. Erro de acesso, falha de rede e lista incompleta não confirmam disponibilidade. Prefira slugs de até 160 caracteres com letras ASCII minúsculas e números em grupos separados por hífens. Respeite rotas reservadas do tema.
4. Na edição, preserve `editorial.document`, `editorial.media`, `sourceOrder` quando existir, slug, formato, estado e datas pertinentes. Guarde o `updatedAt` lido. Trabalhe com a íntegra em vez de enviar apenas os campos alterados.

## Montagem por formato

Considere os valores abaixo como orientações para os formatos nativos desta versão. Se o servidor responder com outros critérios, aplique os atuais.

- **`pontok-v1`**. Capa WebP 3:2, mínimo 756 × 504. Pelo menos 300 palavras e duas seções com título e parágrafos. Preserve introdução, exemplo, checklist, solução, fontes, dados regionais e SEO. Confira as datas e a origem de cada afirmação. Use identificador de capa sem extensão em `document.cover`. Em `seo.related` use dois ou três slugs distintos de outros artigos publicados do mesmo site e formato, ou todos os disponíveis se houver menos de dois. Somente este formato aceita `featured`. Preserve a seleção de destaque do blog salvo autorização para alterá-la.
- **`biddinghand-v1`**. Capa WebP 16:9, mínimo 832 × 466. Use 750 a 950 palavras e seis a oito seções. Distinga `topic` e `category`. Vincule uma fonte HTTPS consultada a pelo menos uma seção em `source`. Inclua exemplo, lista, tabela ou diálogo útil. Em `help`, indique obstáculo, solução e objetivo no infinitivo. Use o slug com extensão `.webp` em `sourceName` da capa.
- **Nos dois artigos**, repita o slug em `document.slug`. Veja em `qualityRules.wordCount` o que entra no total de palavras. Confira separadamente o título em `titleChars` e o resumo em `summaryChars`. Use `get_available_blocks` e `get_block_schema` no site e formato, com `type` para cada bloco necessário. Respeite a ordem em `sections[].blocks`. `callout` destaca um trecho, `table` compara opções e `image` ilustra uma seção.
- **`pontok-radar-v1`**. Resuma e atribua a reportagem verificada. Separe a aplicação prática em `solution`. Mantenha uma chave estável por URL apenas no slug externo. Inclua `quote` e `speaker` juntos se verificados. Não exige seções nem capa.
- **`markdown`**. Confirme suporte do tema. Revise localmente `title`, `excerpt`, `content` e `tags`. A capa opcional entra em `coverImage` com a URL relativa do upload. Entregue a thumb em arquivo separado. Não envie `document`, `media` ou blocos estruturados, nem use `validate_post` ou `preview_post` nesse formato.

## Imagens e acesso

Acesso `read` permite consultar e, para propostas estruturadas, validar e visualizar usando mídias já disponíveis. Não tente gravar. Se faltar a mídia obrigatória, prepare os arquivos locais e informe a pendência. Acesso `write` indica capacidade técnica. Confira se o usuário autorizou o destino e a operação. **Enviar imagem a torna pública mesmo em rascunhos.** Para rascunho privado, mantenha as imagens locais.

- Confira arquivos estáticos de até 5 MiB e 25 megapixels. Nos formatos estruturados, confira o mínimo de 320 × 180 para variantes e imagens internas, além das regras específicas da capa. A tolerância da proporção da capa é de 1%. Não reutilize a capa de outra matéria nem reexporte uma imagem repetida só para alterar o hash.
- Quando autorizado, chame `upload_image` uma vez por arquivo que será usado. No MCP remoto, passe `site` e `base64` puro sem prefixo. No adaptador local, use base64 ou um `filename` simples de arquivo no diretório de upload configurado (`FASTCONTEUDO_IMAGE_DIR` ou `mcp/uploads`). Não envie caminhos locais à conexão remota.
- Para artigo estruturado, copie **de cada retorno** `url` relativa em `/media/…`, `width` e `height` para sua respectiva entrada em `media.cover` e `media.thumbnail`. Preserve `social` e `original` já existentes quando pertinentes. Informe `decorative=false` com `alt` específico de ao menos oito caracteres ou `decorative=true` com `alt` vazio para decoração. Use `caption`, `credit` e `sourceName` quando disponíveis. Não invente URL ou dimensões.

## Conferência, correção e gravação

1. Para proposta estruturada completa, envie a mesma íntegra (`site`, `slug`, `format`, `document`, `media` e `sourceOrder` se aplicáveis) a `validate_post` e `preview_post`. Ambos operam sem salvar. Leia `canPublish` mesmo com HTTP 200. Confira texto, ordem, tabelas, links e imagens na prévia. Compare `currentStatus` e `expectedVersion` com o estado e o `updatedAt` lidos (na criação, `absent` e `new`). Em caso de divergência, interrompa a gravação e releia o post.
2. Confira `quality.metrics`, `quality.issues`, `warnings` e `nextStep`. Localize cada erro por `path`, compare `actual` e `expected` e siga `fix`. Aprofunde uma explicação curta com um exemplo. Corrija um recorte inválido no arquivo e use o novo retorno do upload autorizado. Revise os avisos e repita as duas verificações com a proposta corrigida. Se faltar evidência, permissão ou não houver progresso, pare e reporte a pendência específica. Exija `canPublish=true` nas duas verificações para publicar conteúdo estruturado.
3. Execute apenas a operação autorizada indicada abaixo. Após cada gravação, releia com `get_post` e compare estado, versão, conteúdo, links e mídias. Não publique um rascunho que mudou desde a conferência.

| Situação | Operação |
| --- | --- |
| Novo rascunho estruturado | `save_editorial_post` com a íntegra e `expectedVersion` igual a `"new"` |
| Editar rascunho estruturado | `save_editorial_post` com a íntegra e `expectedVersion` igual ao `updatedAt` originalmente lido |
| Corrigir artigo estruturado no ar com autorização | `publish_revision` com proposta completa validada e `expectedVersion` original, preservando a publicação |
| Rascunho Markdown | Releia antes de `save_post`. Essa ferramenta não tem controle de versão na gravação. Nunca a use sobre um publicado sem autorização para retirá-lo do ar |
| Publicar rascunho conferido de qualquer formato | `publish_post` com `site`, `slug` e `expectedVersion` igual ao `updatedAt` do rascunho relido e conferido |

**Atenção** ao gravar sobre um post publicado. Tanto `save_editorial_post` quanto `save_post` substituem a íntegra e retiram a página do ar. Se a solicitação é apenas sugerir uma revisão, trabalhe localmente.

Em erro 400, corrija a estrutura. Em 422, consulte o relatório em `structuredContent` ou `content[0].text` e resolva os bloqueios. Em 409 ou resposta incerta, releia e compare versões antes de agir. Não repita a escrita às cegas nem substitua alterações de terceiros. Após publicar, confira também a URL pública, a listagem e as imagens no tema quando acessíveis. Informe divergências entre o CMS e a exibição pública.
