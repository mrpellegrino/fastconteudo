# API do FastConteúdo

[Início](../README.md) · [Como usar](como-usar.md) · [Formatos editoriais](editorial/contrato.md) · [Hospedagem](dokploy.md)

Para testar a leitura sem criar uma interface, rode o [blog de demonstração](como-usar.md#rodar-o-blog-de-demonstração). Para gravar, veja [como converter os exemplos MCP em requisições HTTP](como-usar.md#usar-os-mesmos-exemplos-pela-api).

Use as rotas abaixo a partir da URL da sua instalação. No desenvolvimento, a base é `http://127.0.0.1:3410/`. Se o proxy usa o prefixo `/fastconteudo/`, mantenha-o antes de todas as rotas, inclusive `media/`.

## Credenciais e isolamento

O identificador `site` determina o acervo consultado. A credencial comprova o acesso. Envie **uma** credencial no cabeçalho `Authorization: Bearer <valor>`. Use HTTPS fora do computador local. Em operações com corpo, envie `Content-Type: application/json`.

| Credencial | Onde usar | O que permite |
| --- | --- | --- |
| API Key do site | Servidor do blog · `/api/v1/posts` | Consultar apenas os publicados desse site |
| Secret do site | MCP ou servidor editorial · `/admin/posts` e `/admin/media?site=...` | Ler inclusive rascunhos, salvar, publicar, retirar e enviar imagens para o site |
| `ADMIN_TOKEN` da instalação | Painel ou administração · `/admin/*` | Gerenciar sites e credenciais, editar e publicar em todos os sites |
| Sem credencial | `GET /health` e `GET /media/{hash}.{extensão}` | Verificar a saúde do serviço ou abrir uma imagem pela URL |

Guarde as credenciais em ambientes privados. Mantenha-as fora de URLs, logs, Git, HTML, JavaScript do navegador e variáveis `VITE_*`. O servidor do blog deve enviar **somente a API Key** da própria instalação e do site solicitado. Trocar o valor de `site` não muda a autorização da chave.

## Cadastro de sites

Use `ADMIN_TOKEN` ou siga o [passo a passo no painel](como-usar.md#cadastrar-um-site-e-gerenciar-chaves). O cadastro não requer alteração de código nem deploy.

| Método | Rota | Corpo JSON | Retorno |
| --- | --- | --- | --- |
| GET | `/admin/sites` | Sem corpo | HTTP 200 · lista `data` com os sites e o estado das credenciais |
| POST | `/admin/sites` | `{"id":"meu-blog","name":"Meu Blog","origins":[]}` | HTTP 201 · `site`, `apiKey` e `secret` |
| PUT | `/admin/sites/{site}` | `{"name":"Meu Blog","origins":["https://blog.example.org"]}` | HTTP 200 · site atualizado com o mesmo ID |
| POST | `/admin/sites/{site}/rotate` | `{"key":"both"}` | HTTP 201 · `site` e apenas as novas credenciais |
| POST | `/admin/sites/{site}/revoke` | `{"key":"secret"}` | HTTP 201 · `site` com o estado atualizado |

O ID é único e permanente. Use de 1 a 64 caracteres em grupos de letras minúsculas ASCII e números separados por hífen. O nome aceita de 1 a 100 caracteres. Envie até 20 origens completas em `origins`, com até 300 caracteres por origem, sem caminho, consulta ou fragmento. Use HTTPS, com HTTP apenas em `localhost`, `127.0.0.1` e `[::1]`.

Para chamadas entre servidores, use `"origins": []` e omita o cabeçalho `Origin`. Nas leituras de posts com `Origin`, a API verifica a lista daquele site, incluindo protocolo e porta. Mesmo uma origem autorizada precisa da API Key. Para publicação com Secret, faça chamadas entre servidores sem `Origin`.

O objeto de site informa quais credenciais estão ativas.

```json
{
  "id": "meu-blog",
  "name": "Meu Blog",
  "origins": [],
  "hasApiKey": true,
  "hasSecret": true
}
```

As operações `rotate` e `revoke` aceitam `key` igual a `apiKey`, `secret` ou `both`. A primeira também permite emitir uma credencial ausente. A renovação e a revogação invalidam de imediato o valor anterior. A resposta de emissão exibe cada nova credencial **uma única vez**. Salve os valores em um gerenciador de segredos. O arquivo `sites.json` guarda apenas os hashes SHA-256 das credenciais. A listagem nunca permite recuperar os valores originais.

> [!IMPORTANT]
> Ao atualizar uma instalação anterior, emita as chaves dos sites preexistentes `pontok` e `biddinghand` e atualize os servidores dos blogs. As consultas anônimas de posts deixam de funcionar, inclusive nesses dois sites. As imagens continuam públicas.

## Consultar posts publicados

Nas duas rotas abaixo, envie a API Key do site. O exemplo usa o servidor do blog com Node.js 24 e [o arquivo local de configuração](como-usar.md#rodar-o-blog-de-demonstração).

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/api/v1/posts?site=pontok&page=1&pageSize=20` | Resumos publicados e paginação |
| GET | `/api/v1/posts/pontok/primeiro-post` | Post publicado completo |

```js
const apiKey = process.env.FASTCONTEUDO_API_KEY
if (!apiKey) throw new Error('Configure a API Key do PontoK.')
const base = new URL('http://127.0.0.1:3410/')
const url = new URL('api/v1/posts?site=pontok&page=1&pageSize=20', base)
const resposta = await fetch(url, {
  headers: { Authorization: 'Bearer ' + apiKey },
  cache: 'no-store',
  redirect: 'error',
})
if (!resposta.ok) throw new Error('Falha ao ler os posts. HTTP ' + resposta.status)
const { data, meta } = await resposta.json()
console.log(meta.total, data.map(post => post.slug))
```

As listas devolvem `data` e `meta`. A página inicial é 1 e o tamanho padrão é 20, com máximo de 100 posts por página. Use `meta.total` para saber quando parar de buscar.

```json
{
  "data": [],
  "meta": { "page": 1, "pageSize": 20, "total": 0 }
}
```

O parâmetro `site` é obrigatório. Acrescente `format=markdown`, `format=pontok-v1`, `format=pontok-radar-v1` ou `format=biddinghand-v1` para separar os formatos do mesmo site. As listas trazem metadados para os cartões. O detalhe traz o corpo completo.

Para carregar um catálogo estruturado no servidor, adicione `include=editorial` à lista. Uma requisição como `GET /api/v1/posts?site=pontok&format=pontok-v1&include=editorial&pageSize=100&page=1` traz cada documento original em `data[].editorial.document` junto com sua mídia em `editorial.media`, quando houver. Percorra as páginas restantes até alcançar `meta.total`. O mesmo filtro funciona com o Radar e a BiddingHand. O escopo da API Key e a regra de retornar somente publicados permanecem iguais.

Para Markdown, consulte o detalhe e renderize `content` com HTML bruto desativado ou sanitize o HTML antes da exibição. Se o blog fizer cache da página final, separe as entradas por site e defina por quanto tempo uma edição ou retirada pode demorar para aparecer.

## Administração

Use o Secret do site para as operações editoriais. O painel usa a credencial global. Para o envio de imagens com Secret, `site` é obrigatório na consulta. Com `ADMIN_TOKEN`, o envio também aceita a rota sem esse parâmetro.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/admin/posts?site=pontok` | Lista também os rascunhos |
| GET | `/admin/posts/{site}/{slug}` | Lê o documento para revisão |
| PUT | `/admin/posts/{site}/{slug}` | Cria ou substitui um rascunho Markdown |
| PUT | `/admin/posts/{site}/{slug}/editorial` | Grava um documento estruturado completo |
| POST | `/admin/posts/{site}/{slug}/publish` | Publica a versão gravada |
| POST | `/admin/posts/{site}/{slug}/unpublish` | Volta a rascunho |
| POST | `/admin/media?site=pontok` | Recebe `{"base64":"..."}` e devolve `url`, `width` e `height` |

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
| 401 | Credencial, prefixo Bearer, site de destino e eventual revogação ou renovação |
| 403 | Permissão para a operação e origem da chamada |
| 404 | Caminho, site, slug ou post ainda em rascunho na consulta do blog |
| 409 | ID de site já cadastrado ou slug associado a outro formato |
| 429 | Por IP e por minuto, até 120 chamadas administrativas e um limite separado de 120 falhas de autenticação na leitura. Um proxy pode compartilhar a cota entre clientes |

## Configuração

| Variável | Onde é usada | Finalidade |
| --- | --- | --- |
| `ADMIN_TOKEN` | Backend ou Compose | Chave aleatória com pelo menos 32 caracteres |
| `DATA_DIR` | Backend | Diretório dos documentos e imagens. O contêiner usa `/data` |
| `HOST` e `PORT` | Backend | Endereço e porta. Localmente o padrão é `127.0.0.1:3410` |
| `FRONTEND_DIR` | Backend | Diretório do painel compilado. O Dockerfile já o define |
| `CORS_ORIGINS` | Backend | Origens do painel e da mídia, separadas por vírgulas, sem espaços nem barra final. Para leitura de posts com `Origin`, configure `origins` no site |
| `VITE_API_URL` | Painel em desenvolvimento | Endereço da API local. O painel compilado usa a própria origem e o caminho em que está hospedado |
| `FASTCONTEUDO_URL` | MCP | URL base da sua API, incluindo o prefixo quando houver |
| `FASTCONTEUDO_TOKEN` | MCP | Secret do site ou, para um operador global, `ADMIN_TOKEN` |
| `FASTCONTEUDO_SITE` | MCP | ID opcional para limitar o adaptador a um site e preencher o campo `site` nas chamadas |
| `FASTCONTEUDO_API_KEY` | Servidor do blog de demonstração | API Key do site em leitura |
| `FASTCONTEUDO_IMAGE_DIR` | MCP | Caminho absoluto opcional de onde o adaptador lê imagens. O padrão é `mcp/uploads/` |

## Personalizar os canais

Cadastre um ID por blog e use a API Key correspondente no servidor de cada um. Os sites novos aceitam Markdown e os três [formatos estruturados](editorial/contrato.md). Os identificadores originais mantêm suas combinações de formatos. O nome de exibição pode mudar sem afetar o ID, os posts e as URLs.

Para validar a integração em um ambiente de teste, use o mesmo slug em dois sites. Publique no primeiro. Confira se a chave dele lê o artigo, se a chave do segundo é recusada ao consultar o primeiro e se o rascunho continua invisível no segundo. Reinicie a API e repita as leituras. Confira também a prévia e os links específicos de produto antes de adaptar um formato editorial a outra marca.
