# API do FastConteúdo

[Início](../README.md) · [Como usar](como-usar.md) · [Formatos editoriais](editorial/contrato.md) · [Hospedagem](dokploy.md)

Para testar a leitura sem criar uma interface, rode o [blog de demonstração](como-usar.md#rodar-o-blog-de-demonstração). Para gravar, veja [como converter os exemplos MCP em requisições HTTP](como-usar.md#usar-os-mesmos-exemplos-pela-api).

Use as rotas abaixo a partir da URL da sua instalação. No desenvolvimento, a base é `http://127.0.0.1:3410/`. Se o proxy usa o prefixo `/fastconteudo/`, mantenha-o antes de todas as rotas, inclusive `media/`.

## Consultas públicas

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/health` | `{"status":"ok"}` |
| GET | `/api/v1/posts?site=pontok&page=1&pageSize=20` | Resumos publicados e paginação |
| GET | `/api/v1/posts/pontok/primeiro-post` | Post publicado completo |
| GET | `/media/{hash}.{extensão}` | Imagem com o tipo de conteúdo correspondente |

As listas devolvem `data` e `meta`. A página inicial é 1 e o tamanho padrão é 20, com máximo de 100 posts por página. Use `meta.total` para saber quando parar de buscar.

```json
{
  "data": [],
  "meta": { "page": 1, "pageSize": 20, "total": 0 }
}
```

O parâmetro `site` é obrigatório. Acrescente `format=markdown`, `format=pontok-v1`, `format=pontok-radar-v1` ou `format=biddinghand-v1` para separar os formatos do mesmo site. As listas trazem metadados para os cartões. O detalhe traz o corpo completo.

Para Markdown, renderize `content` com HTML bruto desativado ou sanitize o HTML antes da exibição. Para estruturas nativas, use `editorial.document` e `editorial.media`. As respostas de posts publicados pedem revalidação. Se o site fizer cache, defina por quanto tempo uma edição ou retirada pode demorar para aparecer.

## Administração

O painel e o adaptador MCP usam `Authorization: Bearer <ADMIN_TOKEN>`. Em operações com corpo, envie `Content-Type: application/json`. A chave controla os dois canais e deve ficar fora dos sites consumidores, do Git e de variáveis `VITE_*`.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/admin/posts?site=pontok` | Lista também os rascunhos |
| GET | `/admin/posts/{site}/{slug}` | Lê o documento para revisão |
| PUT | `/admin/posts/{site}/{slug}` | Cria ou substitui um rascunho Markdown |
| PUT | `/admin/posts/{site}/{slug}/editorial` | Grava um documento estruturado completo |
| POST | `/admin/posts/{site}/{slug}/publish` | Publica a versão gravada |
| POST | `/admin/posts/{site}/{slug}/unpublish` | Volta a rascunho |
| POST | `/admin/media` | Recebe `{"base64":"..."}` e devolve `url`, `width` e `height` |

### Exemplo de rascunho

Corpo de `PUT /admin/posts/pontok/primeiro-post` em uma instalação própria.

```json
{
  "title": "Como preparar um orçamento?",
  "excerpt": "Uma lista curta para reunir os dados do pedido.",
  "content": "## Antes de calcular o preço\n\nConfirme a quantidade e o prazo de entrega.",
  "tags": ["vendas", "atendimento"]
}
```

O slug usa letras minúsculas sem acento, números e hífens, com até 160 caracteres. O par site e slug identifica um post. O título aceita até 200 caracteres, o resumo até 500 e o conteúdo até 200 mil. Envie `tags: []` se não houver marcadores.

**O PUT substitui todo o documento e salva como rascunho, mesmo se ele já estiver publicado.** Leia o registro atual antes de editar. Para manter uma capa Markdown, inclua em `coverImage` a URL relativa retornada pelo upload. A versão atual não oferece histórico de revisões nem exclusão definitiva pela API.

### Imagens

Envie PNG, JPEG ou WebP de até 5 MiB, em base64 puro, sem o prefixo de uma URL de dados. Para o MCP, é mais simples informar o nome do arquivo em `mcp/uploads/`. O serviço verifica a assinatura e as dimensões, calcula o SHA-256 e guarda o original sem recompressão. O caminho devolvido começa com `/media/`.

A imagem pode ser acessada por qualquer pessoa que tenha a URL, mesmo se o post estiver em rascunho ou for retirado do ar. Envie apenas arquivos próprios para divulgação.

### Diagnóstico

| HTTP | O que verificar |
| --- | --- |
| 400 | Site, slug, campos, tamanho do texto, formato ou dimensões da imagem |
| 401 | Chave administrativa e prefixo Bearer |
| 403 | Permissão para o método solicitado |
| 404 | Caminho, canal, slug ou post ainda em rascunho na consulta pública |
| 409 | A chave já pertence a outro formato. Use o editor correto ou escolha outro slug |
| 429 | Limite de 120 chamadas administrativas por minuto e por IP. Um proxy pode compartilhar a cota entre clientes |

## Configuração

| Variável | Onde é usada | Finalidade |
| --- | --- | --- |
| `ADMIN_TOKEN` | Backend ou Compose | Chave aleatória com pelo menos 32 caracteres |
| `DATA_DIR` | Backend | Diretório dos documentos e imagens. O contêiner usa `/data` |
| `HOST` e `PORT` | Backend | Endereço e porta. Localmente o padrão é `127.0.0.1:3410` |
| `FRONTEND_DIR` | Backend | Diretório do painel compilado. O Dockerfile já o define |
| `CORS_ORIGINS` | Backend | Origens autorizadas no navegador, separadas por vírgulas, sem espaços nem barra final. Consultas de servidor dispensam CORS |
| `VITE_API_URL` | Painel em desenvolvimento | Endereço da API local. O painel compilado usa a própria origem e o caminho em que está hospedado |
| `FASTCONTEUDO_URL` | MCP | URL base da sua API, incluindo o prefixo quando houver |
| `FASTCONTEUDO_TOKEN` | MCP | Mesma chave do backend correspondente |
| `FASTCONTEUDO_IMAGE_DIR` | MCP | Caminho absoluto opcional de onde o adaptador lê imagens. O padrão é `mcp/uploads/` |

## Personalizar os canais

Os canais de exemplo são locais. Para usar dois blogs com Markdown, mantenha os identificadores e associe cada blog ao seu canal. Os documentos estruturados e as prévias de produto usam campos e links próprios das marcas originais.

Para personalizar um fork, verifique estes pontos em conjunto.

1. **Nomes e links do painel.** Edite as abas em [ContentScreen.tsx](../frontend/src/features/content/screens/ContentScreen.tsx), os recursos em [editorial.ts](../frontend/src/features/content/utils/editorial.ts) e as chamadas em [EditorialPreview.tsx](../frontend/src/features/content/components/EditorialPreview.tsx).
2. **Identificadores.** Para mudar o valor de `site`, ajuste as validações de chave e lista em [post.dto.ts](../backend/src/modules/posts/presentation/dtos/post.dto.ts), o [servidor MCP](../mcp/src/server.mjs), o [tipo Site](../frontend/src/features/content/utils/types.ts) e a seleção em [useContent.ts](../frontend/src/features/content/hooks/useContent.ts). Atualize também os valores das abas e os testes. Os registros antigos continuam com o identificador original até uma migração.
3. **Formatos.** Defina a correspondência entre site e formato em [save-editorial.usecase.ts](../backend/src/modules/posts/application/use-cases/save-editorial.usecase.ts). Ao criar um formato, revise [esquemas](../backend/src/modules/posts/presentation/dtos/editorial.dto.ts), [resumos e Markdown](../backend/src/modules/posts/application/editorial.ts), filtros, MCP e prévias.
4. **Verificação.** Teste em um volume separado com o mesmo slug nos dois sites. Confirme que publicar em um canal mantém o rascunho do outro fora da API pública. Confira as imagens, a prévia e a leitura após reinício antes de migrar o acervo.
