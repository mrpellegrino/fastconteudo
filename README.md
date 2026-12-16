# FastConteúdo

Publique em mais de um blog sem fazer deploy a cada artigo. Cadastre os sites no **painel web** e envie textos e imagens pelo painel ou pelo **MCP do Codex**. O servidor de cada blog consulta a API com sua própria chave na hora de montar a página e mantém seu próprio layout.

**[Como usar o FastConteúdo · Guia passo a passo com imagens](docs/como-usar.md)**

Comece pelo [cadastro de sites e emissão de chaves](docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves). Faça o primeiro teste com o [painel](docs/como-usar.md#usar-o-painel) e veja o artigo no [blog de demonstração](docs/como-usar.md#rodar-o-blog-de-demonstração). Depois, experimente os [quatro exemplos de conteúdo](docs/como-usar.md#escolher-o-formato-e-enviar-a-capa) e configure uma [rotina diária no Codex](docs/como-usar.md#preparar-a-rotina-diária).

[Primeiro post](#primeiro-post) · [Dependências](#dependências) · [MCP no Codex](#mcp-no-codex) · [Referência da API](docs/api.md) · [Deploy com Dokploy](docs/dokploy.md) · [Uso do projeto](#uso-do-projeto)

## Como funciona

[![Fluxo do FastConteúdo. O painel emite chaves. O Codex publica com o Secret do site. Cada blog usa sua API Key para ler posts publicados. As imagens têm URLs públicas. O código segue um fluxo separado de deploy pelo GitHub.](docs/fluxo.svg)](docs/fluxo.svg)

1. **Cadastre o site.** Entre no painel com `ADMIN_TOKEN` e abra **Gerenciar sites**. Cada novo cadastro recebe um ID permanente e duas credenciais individuais, exibidas somente na emissão.
2. **Crie o rascunho.** O Codex envia o texto e a capa pelo adaptador MCP usando o **Secret** do site. Você também pode escrever em Markdown diretamente no painel.
3. **Revise e publique.** Confira a prévia no painel e publique a versão aprovada. O servidor guarda o texto e as imagens.
4. **Exiba no blog.** O servidor do blog usa a **API Key** para ler os posts publicados daquele ID. O slug identifica o artigo dentro do site. A consulta durante a visita dispensa um novo build a cada postagem.

O GitHub e o Dokploy entram em cena quando você atualiza o **software**. A rotina editorial pode funcionar só com o servidor, a API e o cliente que você escolher.

> [!IMPORTANT]
> Cada instalação tem um operador e começa sem posts. Os sites `pontok` e `biddinghand` já vêm cadastrados, sem chaves. **Antes de atualizar de uma versão anterior, faça [backup do volume](docs/dokploy.md#backup-e-reversão).** A atualização migra os posts para v3. Emita as chaves desses sites e configure os blogs. A leitura anônima de posts agora retorna HTTP 401. As imagens continuam públicas. [Veja como integrar outros blogs](#como-usar-com-outros-blogs).

## Primeiro post

### 1. Instale e inicie

Com Git, Node.js 24 e npm disponíveis, execute estes comandos na pasta onde deseja criar o projeto.

```sh
git clone https://github.com/mrpellegrino/fastconteudo.git
cd fastconteudo
npm --prefix backend ci
npm --prefix frontend ci
npm run setup
npm --prefix backend run start:dev
```

Em outro terminal, abra a pasta `fastconteudo` e inicie o painel.

```sh
npm --prefix frontend run dev
```

O comando `npm run setup` cria os arquivos de ambiente que faltam, gera uma chave local e prepara `mcp/uploads/`. Ele mantém as configurações que já existiam. A [saúde da API](http://127.0.0.1:3410/health) deve responder `{"status":"ok"}`.

<details>
<summary><strong>Alternativa com Docker Compose</strong> · API e painel na mesma porta</summary>

Depois de clonar o repositório, copie `.env.example` para `.env` na raiz. Defina `ADMIN_TOKEN` com uma chave aleatória de pelo menos 32 caracteres. Para gerar uma chave local, use um gerenciador de senhas ou o comando abaixo em um terminal privado.

```sh
docker run --rm node:24-bookworm-slim node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
docker compose up -d --build
```

Abra [http://localhost:3410](http://localhost:3410) e entre com a chave do `.env` da raiz. O Compose publica a porta apenas no próprio computador e persiste o acervo no volume `content`. O comando `docker compose down` preserva esse volume. A opção `-v` o apaga.

Se já estiver rodando o backend local, pare-o antes de usar o Compose na mesma porta. Para usar o MCP com o Compose, configure `mcp/.env` com o ID e o Secret do site e a URL `http://127.0.0.1:3410`.

</details>

### 2. Publique um exemplo

1. Abra o [painel local](http://localhost:3411). Entre com o valor de `ADMIN_TOKEN` do arquivo `backend/.env`. No Compose, use a porta e o arquivo da seção anterior.
2. Em **Gerenciar sites**, selecione **PontoK**. Na primeira configuração, escolha **Emitir ambas** e confirme. Guarde a API Key e o Secret em um gerenciador de segredos. Se já houver uma API Key ativa, use o valor guardado para evitar interromper uma integração.
3. Na biblioteca do **PontoK**, use o slug `primeiro-post`, um título, um resumo e alguns parágrafos em Markdown. Clique em **Salvar rascunho** e depois em **Publicar**.
4. Na raiz do projeto, crie o arquivo privado `.env.blog`, ignorado pelo Git. Em um editor local, inclua a linha `FASTCONTEUDO_API_KEY=` e cole a API Key do PontoK depois do sinal de igual. Mantenha o Secret separado, no ambiente de publicação.

Para ver a publicação em uma página de exemplo, mantenha a API aberta e execute em outro terminal com Node.js 24.

```sh
node --env-file=.env.blog docs/exemplos/blog.mjs pontok
```

Abra [o blog local](http://127.0.0.1:3412/). Retire o post do ar e recarregue a página para conferir a mudança. O [código do exemplo](docs/exemplos/blog.mjs) consulta a API no servidor e envia o HTML ao navegador sem expor a chave.

> [!NOTE]
> Salvar uma edição de um post publicado o retira do ar até a próxima publicação. A gravação substitui o documento inteiro. As imagens ficam públicas a partir do envio, inclusive em rascunhos.

## Dependências

| Componente | O que faz | Quando instalar |
| --- | --- | --- |
| Node.js 24 e npm | Executam a API, a compilação do painel e o adaptador MCP | Desenvolvimento local e máquina do MCP. A imagem Docker já inclui o Node |
| NestJS, Express e TypeScript | Servem a API, verificam a chave e validam os dados com `class-validator` e Zod | `npm --prefix backend ci` |
| lowdb 7 e disco local | O volume guarda posts em `posts.json` e cadastros em `sites.json` | Incluídos no backend |
| Disco local, `file-type`, `image-size` e SHA-256 | Identificam o formato, conferem dimensões e guardam os bytes originais em `media/` | Incluídos no backend. Em produção, monte um volume persistente |
| React e Vite | Entregam o painel e as prévias dos posts | `npm --prefix frontend ci` |
| SDK do Model Context Protocol e Zod | Conectam um assistente compatível à API por um adaptador local via `stdio` | `npm --prefix mcp ci` se quiser usar o MCP |
| Docker Compose ou Dokploy | Executam o painel e a API juntos com o [Dockerfile](Dockerfile) | Opcionais, conforme seu ambiente |
| Playwright e Google Chrome | Exercitam o painel em navegador real | Só para os testes de interface |

O backend funciona sem servidor de banco separado, Redis ou armazenamento de objetos. O lowdb carrega o banco na memória e regrava o arquivo a cada alteração. Mantenha **um único processo de API por volume** e faça backup de `posts.json`, `sites.json` e `media/` juntos.

## MCP no Codex

O adaptador roda na máquina em que o Codex executa suas tarefas. Ele pode usar uma API local ou a sua instalação remota por HTTPS.

O [guia de configuração do MCP](docs/como-usar.md#conectar-o-codex-por-mcp) inclui comandos para PowerShell, macOS e Linux e exemplos de instruções para criar, revisar e publicar um post.

```sh
npm --prefix mcp ci
```

O setup local prepara `mcp/.env` com a chave administrativa global. Para limitar uma tarefa a um blog, preencha `FASTCONTEUDO_SITE` com o ID do site e substitua `FASTCONTEUDO_TOKEN` pelo **Secret** correspondente. Para uma instância remota, copie [mcp/.env.example](mcp/.env.example) para `mcp/.env.production`, defina também `FASTCONTEUDO_URL` com a URL base HTTPS da instalação e guarde o arquivo na máquina do Codex. Substitua os caminhos abaixo por caminhos absolutos no arquivo de configuração do Codex.

```toml
[mcp_servers.fastconteudo]
command = "node"
args = ["--env-file=C:/projetos/fastconteudo/mcp/.env", "C:/projetos/fastconteudo/mcp/src/server.mjs"]
```

Para produção, troque o arquivo de ambiente acima por `mcp/.env.production`. O MCP aceita a raiz do domínio ou o prefixo `/fastconteudo/`. Use a URL final, sem redirecionamentos. HTTP só funciona no próprio computador.

| Tarefa | Ferramenta |
| --- | --- |
| Listar e conferir posts, inclusive rascunhos | `list_posts`, `get_post` |
| Enviar uma imagem de `mcp/uploads/` | `upload_image` |
| Salvar Markdown | `save_post` |
| Salvar um artigo estruturado ou nota do Radar | `save_editorial_post` |
| Publicar ou retirar do ar | `publish_post`, `unpublish_post` |

Experimente em uma sessão do Codex com o MCP habilitado.

> Use o FastConteúdo para consultar com get_post o site pontok e o slug teste-do-mcp. Se retornar 404, crie um rascunho Markdown com um parágrafo sobre atendimento, salve, releia com get_post e me mostre o resumo. Preserve qualquer registro existente. Aguarde minha revisão antes de publicar.

Para uma rotina diária, agende a tarefa no cliente. Informe o canal, as fontes a conferir e quando ele pode publicar. O servidor só publica mediante uma chamada explícita.

## Como usar com outros blogs

No painel, abra **Gerenciar sites → Novo site**. Informe nome e identificador, como `meu-blog`. Deixe as origens em branco para chamadas de servidor sem `Origin`. Clique em **Cadastrar e gerar chaves**. A consulta `GET /api/v1/posts?site=meu-blog` exige a API Key desse novo site. Trocar o ID na URL com a chave de outro blog não libera o acesso.

Para buscar a publicação criada no exemplo do PontoK, faça a consulta no servidor do blog ao receber a visita. O trecho também funciona em um arquivo `consulta.mjs` na raiz, executado com `node --env-file=.env.blog consulta.mjs`. Ao mudar de blog, atualize o ID, a API Key e o slug.

```js
const base = new URL('http://127.0.0.1:3410/')
const site = 'pontok'
const slug = 'primeiro-post'
const url = new URL(`api/v1/posts/${site}/${encodeURIComponent(slug)}`, base)
const apiKey = process.env.FASTCONTEUDO_API_KEY
if (!apiKey) throw new Error('Configure a API Key do site.')
const resposta = await fetch(url, {
  headers: { Authorization: 'Bearer ' + apiKey },
  cache: 'no-store',
  redirect: 'error',
})
if (!resposta.ok) throw new Error(`Post indisponível (HTTP ${resposta.status})`)

const post = await resposta.json()
const capa = post.coverImage && new URL(post.coverImage.slice(1), base).href
console.log(post.title, post.editorial?.document ?? post.content, capa)
```

Em produção, use uma base HTTPS de confiança com barra final, como `https://conteudo.exemplo.com/` ou `https://www.exemplo.com/fastconteudo/`. O trecho preserva o prefixo ao resolver a capa. Guarde a API Key apenas no servidor. Nunca inclua credenciais no JavaScript do navegador, em URLs ou variáveis `VITE_*`.

- **Site estático** — uma integração inicial precisa levar a busca dos posts para o momento da visita. Atualize também as rotas, os metadados e o sitemap. Uma busca feita só durante o build continua exigindo deploy a cada mudança.
- **Formatos próprios** — os modelos `pontok-v1`, `pontok-radar-v1` e `biddinghand-v1` preservam os campos dos blogs originais. Renderize `editorial.document` para manter fontes, tabelas, legendas e chamadas. Consulte o [contrato editorial](docs/editorial/contrato.md) e a [análise de 92 artigos e 8 notas](docs/editorial/analise.md).
- **Gestão de acesso** — o painel permite editar nomes e origens, emitir, renovar ou revogar cada chave separadamente. Consulte o [guia de gestão](docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves) e o [contrato da API de sites](docs/api.md#cadastro-de-sites).

## Operação e testes

Consulte a [referência da API](docs/api.md) para rotas, autenticação e limites. O [guia do Dokploy](docs/dokploy.md) cobre GitHub, HTTPS, persistência, backup e reversão. O [registro da arquitetura](docs/decisions/001-persistencia.md) descreve os limites de uso.

Com as dependências dos três diretórios instaladas, rode os comandos na raiz. As suítes usam dados temporários. Os dois últimos comandos exigem Google Chrome.

```sh
npm run build
npm run lint
npm test
npm --prefix frontend run test:ui
npm --prefix frontend run test:production
```

## Uso do projeto

Você pode baixar o FastConteúdo, instalar uma instância no seu servidor e adaptá-la para publicar nos seus próprios blogs. O repositório contém o software, exemplos e documentação. Cada instalação usa credenciais, imagens e textos próprios.

O [pacote da raiz](package.json) indica ISC e o [backend](backend/package.json) ainda indica `UNLICENSED`. O mantenedor ainda precisa definir uma licença uniforme para redistribuição do conjunto.
