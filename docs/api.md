# API do FastConteúdo

[Início](../README.md) · [Como usar](como-usar.md) · [Formatos editoriais](editorial/contrato.md) · [Hospedagem](dokploy.md)

Para testar a leitura sem criar uma interface, rode o [blog de demonstração](como-usar.md#rodar-o-blog-de-demonstração). Para gravar, veja [como converter os exemplos MCP em requisições HTTP](como-usar.md#usar-os-mesmos-exemplos-pela-api).

Use as rotas abaixo a partir da URL da sua instalação. No desenvolvimento, a base é `http://127.0.0.1:3410/`. Se o proxy usa o prefixo `/fastconteudo/`, mantenha-o antes de todas as rotas, inclusive `media/`.

## Credenciais e isolamento

Use HTTPS fora do computador local. Envie `Content-Type: application/json` nas operações com corpo JSON. Cada cliente recebe uma forma de acesso adequada à sua função.

| Cliente | Autenticação | O que permite |
| --- | --- | --- |
| Servidor do blog | `Authorization: Basic <base64>` com Client ID e Client Secret | Consultar apenas os posts publicados do próprio site em `/api/v1/posts` |
| Cliente MCP remoto | Bearer individual após ativação | Acesso de leitura ou edição ao site escolhido |
| Adaptador MCP local ou servidor editorial | `Authorization: Bearer <token MCP>` | Consultar rascunhos, editar, publicar, retirar e enviar imagens pelo site cadastrado |
| Operador | Usuário e senha no login, depois `Authorization: Bearer <token de sessão>` | Gerenciar sites, credenciais e posts de toda a instalação |
| Visitante | Sem credencial | Consultar `GET /health` ou abrir uma imagem em `GET /media/{hash}.{extensão}` |

Guarde os segredos de cada serviço somente em seu ambiente privado. Mantenha-os fora de URLs, logs, Git, HTML, código do navegador e variáveis públicas como `VITE_*` e `NEXT_PUBLIC_*`.

## Sessão do painel

Configure `ADMIN_USERNAME` e `ADMIN_PASSWORD` no FastConteúdo. Para entrar pela API, envie `POST /admin/login` com `{"username":"<usuário>","password":"<senha>"}`. A resposta HTTP 200 traz `{"token":"<token de sessão>"}` para chamar as rotas administrativas com Bearer. O painel mantém o token em memória.

Para encerrar a sessão, envie `POST /admin/logout` com o mesmo Bearer. O retorno é HTTP 204. A API mantém até 32 sessões em memória e descarta a mais antiga ao atingir esse limite. A sessão também expira após 8 horas ou ao reiniciar a API. Depois disso, faça login novamente.

## Cadastro de sites

Use uma sessão de operador ou siga o [passo a passo no painel](como-usar.md#cadastrar-um-site-e-gerenciar-chaves). O cadastro dispensa alteração de código e deploy.

| Método | Rota | Corpo JSON | Retorno |
| --- | --- | --- | --- |
| GET | `/admin/sites` | Sem corpo | HTTP 200 · lista `data` com os sites e o estado das credenciais |
| POST | `/admin/sites` | `{"id":"meu-blog","name":"Meu Blog","origins":[]}` | HTTP 201 · `site`, `clientId`, `clientSecret` e `secret` |
| PUT | `/admin/sites/{site}` | `{"name":"Meu Blog","origins":[]}` | HTTP 200 · site atualizado com o mesmo ID |
| POST | `/admin/sites/{site}/client` | `{}` | HTTP 201 · `site`, `clientId` e `clientSecret`, se ainda não houver par ativo |
| POST | `/admin/sites/{site}/rotate` | `{"key":"both"}` | HTTP 201 · `site` e apenas as novas credenciais |
| POST | `/admin/sites/{site}/revoke` | `{"key":"secret"}` | HTTP 201 · `site` com o estado atualizado |

O ID é único e permanente. Use de 1 a 64 caracteres em grupos de letras minúsculas ASCII e números separados por hífen. O nome aceita de 1 a 100 caracteres. Envie até 20 origens completas em `origins`, com até 300 caracteres por origem, sem caminho, consulta ou fragmento. Use HTTPS, com HTTP apenas em `localhost`, `127.0.0.1` e `[::1]`.

Use `"origins": []` nos novos sites. As leituras Basic e as chamadas com token MCP são de servidor para servidor. Ambas recusam o cabeçalho `Origin`, mesmo se a origem estiver cadastrada. A lista de origens limita apenas o uso de antigas API Keys durante a migração.

O objeto de site informa quais credenciais estão ativas.

```json
{
  "id": "meu-blog",
  "name": "Meu Blog",
  "origins": [],
  "clientId": "<identificador gerado>",
  "hasSecret": true
}
```

`site.id` identifica o acervo e segue o mesmo durante uma renovação. `site.clientId` informa o Client ID atual ou `null` quando o par está inativo. `site.hasSecret` indica se o token MCP está ativo.

| Valor de `key` | Efeito em `rotate` | Efeito em `revoke` |
| --- | --- | --- |
| `client` | Gera outro `clientId` e `clientSecret` para leitura | Desativa a leitura pelo par |
| `secret` | Gera outro token MCP, devolvido no campo `secret` | Desativa o token MCP manual |
| `both` | Renova os dois acessos | Desativa os dois acessos |

A troca ou revogação vale imediatamente. A API só devolve `clientSecret` e `secret` quando os gera. Guarde os valores em um gerenciador de segredos. O arquivo `sites.json` persiste o Client ID e os hashes SHA-256 dos segredos. A listagem não recupera os segredos originais.

> [!IMPORTANT]
> Para substituir uma API Key sem interromper um blog, emita o primeiro par com `POST /admin/sites/{site}/client`. Após atualizar e validar o consumidor, chame `POST /admin/sites/{site}/revoke` com `{"key":"apiKey"}` para revogar apenas a chave antiga. A renovação ou revogação com `client` ou `both` invalida a API Key imediatamente. Veja a [migração completa](../backend/migrations/004-clients.md).

## Conexões MCP por instrução

O [fluxo no painel](como-usar.md#conectar-minha-ia) é independente do token MCP manual e do par do blog. A conexão está vinculada a um único site.

| Método e rota | Credencial e retorno |
| --- | --- |
| `GET /admin/sites/{site}/connections` | Sessão administrativa. Lista `data` com nome, ID, acesso, estado, datas de criação, ativação, validade, último uso e revogação. |
| `POST /admin/sites/{site}/connections` | Sessão administrativa. Envie `{"name":"Redação","access":"read","days":30}`. Devolve `connection` e `setupPath` relativo à base pública da instalação. |
| `POST /admin/sites/{site}/connections/{id}/revoke` | Sessão administrativa. Invalida o convite ou token da conexão e devolve o registro atualizado. |
| `GET /mcp/agent/{id}.md` | Guia de instalação para um convite pendente. Não devolve credenciais nem ativa o acesso. |
| `POST /mcp/agent/{id}/activate` | Bearer com o código do fragmento privado do link. Sem corpo. Consome o código de forma atômica e entrega `token`, `site`, `access` e `expiresAt`. |
| `POST /mcp` | Bearer com o token da conexão. [Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), sem sessão persistente do protocolo. GET e DELETE retornam 405. |

Use nome de 1 a 60 caracteres, `days` de 30, 90 ou 365 e `access` igual a `read` ou `write`. O prazo da conexão começa na emissão. O link de instalação é válido por 15 minutos. O fragmento após `#` permanece no cliente até a ativação. Não registre a resposta de emissão, os cabeçalhos de autorização ou a credencial de ativação em logs. Os estados possíveis são `pending`, `active`, `expired` e `revoked`. O último uso é atualizado no máximo uma vez por minuto.

A permissão `read` expõe nove ferramentas de consulta, orientação, validação e prévia. A permissão `write` expõe as 15 ferramentas. As rotas editoriais da API também verificam o site e o nível de acesso a cada requisição, inclusive no acesso direto. A sessão administrativa e o token do adaptador local não autenticam o transporte remoto. As chamadas POST de ativação e MCP recusam o cabeçalho `Origin`. O envio remoto de imagens exige base64. Caminhos de arquivos do servidor não são aceitos.

## Consultar posts publicados

O servidor codifica a sequência `clientId:clientSecret` em Base64 a partir de UTF-8 e envia o resultado depois de `Basic `. Base64 é reversível. Proteja a conexão com HTTPS. O exemplo usa Node.js 24 e o [arquivo de configuração do blog](como-usar.md#rodar-o-blog-de-demonstração).

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/api/v1/posts?page=1&pageSize=20` | Resumos publicados do site associado ao par e paginação |
| GET | `/api/v1/posts/pontok/primeiro-post` | Post publicado completo |

```js
const { FASTCONTEUDO_URL, FASTCONTEUDO_CLIENT_ID: id, FASTCONTEUDO_CLIENT_SECRET: secret } = process.env
if (!id || !secret) throw new Error('Configure o Client ID e o Client Secret do blog.')
const base = new URL(FASTCONTEUDO_URL)
if (!base.pathname.endsWith('/')) base.pathname += '/'
const url = new URL('api/v1/posts?page=1&pageSize=20', base)
const resposta = await fetch(url, {
  headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') },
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

Na lista, `site` é opcional com Basic. Se você o incluir, use o identificador editorial do site vinculado ao par. No detalhe use `site` e `slug` retornados pela lista. O servidor recusa o acesso a qualquer outro site. Acrescente `format=markdown`, `format=pontok-v1`, `format=pontok-radar-v1` ou `format=biddinghand-v1` para separar os formatos do mesmo site. As listas trazem metadados para os cartões. O detalhe traz o corpo completo.

Para carregar um catálogo estruturado no servidor, adicione `include=editorial` à lista. Uma requisição como `GET /api/v1/posts?site=pontok&format=pontok-v1&include=editorial&pageSize=100&page=1` traz cada documento original em `data[].editorial.document` junto com sua mídia em `editorial.media`, quando houver. Percorra as páginas restantes até alcançar `meta.total`. O mesmo filtro funciona com o Radar e a BiddingHand. Cada consulta retorna somente os publicados do site autorizado.

Para Markdown, consulte o detalhe e renderize `content` com HTML bruto desativado ou sanitize o HTML antes da exibição. Se o blog fizer cache da página final, separe as entradas por site e defina por quanto tempo uma edição ou retirada pode demorar para aparecer.

## Administração

Use o token MCP do site ou uma sessão do painel, ambos com Bearer. Para enviar imagens com o token MCP, inclua `site` na consulta. Com uma sessão do painel, o envio também aceita a rota sem esse parâmetro.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/admin/posts?site=pontok` | Lista também os rascunhos |
| GET | `/admin/posts/{site}/{slug}` | Lê o documento para revisão |
| GET | `/admin/posts/{site}/schema/{format}` | Devolve `format`, o JSON Schema em `schema` e as regras de publicação em `qualityRules` |
| POST | `/admin/posts/{site}/{slug}/validate` | Avalia a proposta sem gravar e retorna `canPublish` e `quality` |
| POST | `/admin/posts/{site}/{slug}/preview` | Acrescenta a prévia textual à avaliação sem gravar |
| POST | `/admin/posts/{site}/{slug}/revision?expectedVersion={updatedAt}` | Substitui o documento estruturado publicado sem tirá-lo do ar |
| PUT | `/admin/posts/{site}/{slug}` | Cria ou substitui um rascunho Markdown |
| PUT | `/admin/posts/{site}/{slug}/editorial` | Grava um documento estruturado completo |
| POST | `/admin/posts/{site}/{slug}/publish` | Publica a versão gravada |
| POST | `/admin/posts/{site}/{slug}/unpublish` | Volta a rascunho |
| POST | `/admin/media?site=pontok` | Recebe `{"base64":"..."}` e devolve `url`, `width` e `height` |

### Validar e revisar sem interromper a publicação

As rotas de esquema, validação, prévia e revisão atendem `pontok-v1`, `pontok-radar-v1` e `biddinghand-v1`, conforme o site. Envie a `validate`, `preview`, `editorial` e `revision` o mesmo corpo JSON com `format`, `document`, `media` e, se necessário, `sourceOrder`. A capa é obrigatória nos artigos. Os [blocos opcionais](editorial/contrato.md#blocos-dos-artigos) ficam dentro das seções. `site` e `slug` identificam a rota. Preserve `document.slug` nos artigos.

Consulte `GET /admin/posts/{site}/schema/{format}` antes de criar o documento. `schema` descreve o corpo aceito e `qualityRules` informa os limites de publicação vigentes para texto, imagens e recursos do formato. Os exemplos de documentação precisam de conteúdo próprio e fontes reais. Links de demonstração como `example.org` bloqueiam a publicação.

**HTTP 200 em `validate` e `preview` indica que a avaliação terminou.** Verifique `canPublish`. A resposta inclui `site`, `slug`, `format`, `currentStatus`, `expectedVersion` e `warnings` sobre o estado atual. A prévia acrescenta `preview` com título, resumo, mídia se presente, estrutura das seções e texto. As imagens devem estar enviadas antes. Nenhuma dessas consultas salva o post.

| Campo | Como interpretar |
| --- | --- |
| `valid`, `canPublish` e `quality.canPublish` | Nas duas consultas, os três são `false` se houver algum erro de qualidade. |
| `quality.metrics` | `words`, `sections`, `titleChars` e `summaryChars`. A contagem segue o formato. |
| `quality.issues[]` | Cada item traz `severity`, `code`, `path`, `message` e `fix`. `actual` e `expected` são opcionais. O caminho é um array de nomes e índices a partir de zero. Corrija cada erro (`error`) e revise os avisos (`warning`), que permitem publicar. |

O backend reavalia o conteúdo estruturado na publicação e na revisão. **HTTP 422** traz `message`, `canPublish: false`, `quality` e a mesma lista de pendências em `issues`. A gravação foi recusada. O rascunho ou a versão no ar permanece como estava. O adaptador MCP inclui `nextStep` e concentra as pendências em `quality.issues`. Veja o [exemplo de resposta e correção](editorial/contrato.md#corrigir-uma-proposta-pelo-mcp).

- Para criar um rascunho estruturado, use `PUT .../editorial?expectedVersion=new`. Para editar, passe o `updatedAt` lido no GET original. A resposta traz o resumo, `quality` e `canPublish`. Ao criar ou atualizar um rascunho, a API admite pendências de qualidade. Sobre uma publicação, a API exige `canPublish: true` e o PUT aceito retira a página do ar.
- Para publicar ou retirar, passe o `updatedAt` conferido em `?expectedVersion=` nas rotas `publish` ou `unpublish`. Nessas três rotas o parâmetro é opcional para compatibilidade. O PUT Markdown não o utiliza.
- Para corrigir diretamente um post estruturado já publicado, use por exemplo `POST /admin/posts/pontok/minha-materia/revision?expectedVersion=2026-05-05T14:32:08.123Z`. Substitua a data ilustrativa pelo `updatedAt` original em UTC com milissegundos. A versão é obrigatória. A resposta HTTP 200 traz `quality`, `canPublish` e o resumo com novo `updatedAt`, mantendo `publishedAt` e o estado publicado.
- Em HTTP 409, releia o documento, compare as versões e revise a proposta antes de repetir. Copiar a versão mais recente sem conferir o texto pode apagar o trabalho de outra pessoa.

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

Envie PNG, JPEG ou WebP estático de até 5 MiB e 25 megapixels, em base64 puro, sem o prefixo de uma URL de dados. Para o MCP, é mais simples informar o nome do arquivo em `mcp/uploads/`. O serviço verifica a assinatura, decodifica o arquivo com `sharp`, calcula o SHA-256 e guarda o original sem recompressão. As dimensões consideram a orientação da imagem. O caminho devolvido começa com `/media/`.

Um upload aceito pode não atender aos [critérios editoriais da capa](editorial/contrato.md#regras-de-qualidade). Para os artigos, use WebP na proporção e resolução do formato. Nas imagens estruturadas, indique `decorative: true` com `alt: ""` ou `decorative: false` com uma descrição específica de pelo menos 8 caracteres. Copie `url`, `width` e `height` do upload. A verificação automática não confirma veracidade, estética ou originalidade visual.

A imagem pode ser acessada por qualquer pessoa que tenha a URL, mesmo se o post estiver em rascunho ou for retirado do ar. Envie apenas arquivos próprios para divulgação.

### Diagnóstico

| HTTP | O que verificar |
| --- | --- |
| 400 | Estrutura inválida, slug, campos, limites do esquema, arquivo inválido ou dimensões divergentes. Confira `message` e os caminhos em `issues` quando presentes |
| 401 | Credenciais, uso de Basic ou Bearer, site de destino, validade da sessão e eventual renovação |
| 403 | Permissão para a operação e origem da chamada |
| 404 | Caminho, site, slug ou post ainda em rascunho na consulta do blog |
| 409 | Versão desatualizada, revisão sem post publicado ou sem versão, slug associado a outro formato, site duplicado ou par já emitido |
| 422 | Qualidade insuficiente ao publicar, revisar ou substituir um publicado. Corrija `quality.issues` e repita `validate` e `preview` |
| 429 | Por IP e por minuto, até 120 chamadas administrativas, 10 falhas de login e 120 falhas de autenticação na leitura. Um proxy pode compartilhar a cota entre clientes |

## Configuração

| Variável | Onde é usada | Finalidade |
| --- | --- | --- |
| `ADMIN_USERNAME` | Backend ou Compose | Usuário do operador com até 128 caracteres |
| `ADMIN_PASSWORD` | Backend ou Compose | Senha exclusiva do operador com 12 a 1024 caracteres |
| `DATA_DIR` | Backend | Diretório dos documentos e imagens. O contêiner usa `/data` |
| `HOST` e `PORT` | Backend | Endereço e porta. Localmente o padrão é `127.0.0.1:3410` |
| `FRONTEND_DIR` | Backend | Diretório do painel compilado. O Dockerfile já o define |
| `CORS_ORIGINS` | Backend | Origens do painel e da mídia, separadas por vírgulas, sem espaços nem barra final |
| `VITE_API_URL` | Painel em desenvolvimento | Endereço da API local. O painel compilado usa a própria origem e o caminho em que está hospedado |
| `FASTCONTEUDO_URL` | Servidor do blog e MCP | URL base da sua API, incluindo o prefixo quando houver |
| `FASTCONTEUDO_TOKEN` | MCP | Token MCP do site, devolvido como `secret` |
| `FASTCONTEUDO_SITE` | MCP | ID opcional para limitar o adaptador a um site e preencher o campo `site` nas chamadas |
| `FASTCONTEUDO_CLIENT_ID` | Servidor do blog | Identificador gerado pelo FastConteúdo |
| `FASTCONTEUDO_CLIENT_SECRET` | Servidor do blog | Segredo de leitura correspondente ao Client ID |
| `FASTCONTEUDO_IMAGE_DIR` | MCP | Caminho absoluto opcional de onde o adaptador lê imagens. O padrão é `mcp/uploads/` |

## Personalizar os canais

Cadastre um ID por blog e use o par Client ID e Client Secret correspondente no servidor de cada um. Os sites novos aceitam Markdown e os três [formatos estruturados](editorial/contrato.md). Os identificadores originais mantêm suas combinações de formatos. O nome de exibição pode mudar sem afetar o ID, os posts e as URLs.

Para validar a integração em um ambiente de teste, use o mesmo slug em dois sites. Publique no primeiro. Confira se o par dele lê o artigo, se o par do segundo é recusado ao consultar o primeiro e se o rascunho continua invisível no segundo. Reinicie a API e repita as leituras. Confira também a prévia e os links específicos de produto antes de adaptar um formato editorial a outra marca.
