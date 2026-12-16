# FastConteúdo

O FastConteúdo é um CMS para agentes de IA. Você escolhe o site, a pauta e o que a IA pode publicar. Pelo **MCP**, o agente descobre os formatos, monta o artigo e confere a prévia. O servidor de cada blog consulta a API na hora da visita e mantém seu próprio layout, sem deploy a cada artigo.

**[Como usar o FastConteúdo · Guia passo a passo com imagens](docs/como-usar.md)**

Comece pelo [cadastro de sites e emissão de chaves](docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves). [Conecte sua IA com uma mensagem](docs/como-usar.md#conectar-minha-ia), [copie as instruções para o agente](docs/como-usar.md#orientar-a-ia-pelo-painel) e teste com uma pauta antes de configurar uma [rotina diária no Codex](docs/como-usar.md#preparar-a-rotina-diária). Para experimentar localmente, use o [painel](docs/como-usar.md#usar-o-painel), o [blog de demonstração](docs/como-usar.md#rodar-o-blog-de-demonstração) e os [quatro exemplos](docs/como-usar.md#escolher-o-formato-e-enviar-a-capa).

[Primeiro post](#primeiro-post) · [Skill editorial](#skill-editorial-para-qualquer-blog) · [Dependências](#dependências) · [MCP no Codex](#mcp-no-codex) · [Referência da API](docs/api.md) · [Deploy com Dokploy](docs/dokploy.md) · [Uso do projeto](#uso-do-projeto)

## Como funciona

[![O operador entra no painel com usuário e senha. A IA usa o MCP do site com a permissão escolhida. O servidor do blog usa Client ID e Client Secret para ler posts publicados. O GitHub e o Dokploy atualizam o software.](docs/fluxo.svg)](docs/fluxo.svg)

1. Entre no **painel** com usuário e senha. Em **Gerenciar sites**, cadastre o blog.
2. Clique em **Copiar .env do site**. O FastConteúdo gera um **Client ID** e um **Client Secret** exclusivos para o servidor desse blog.
3. Clique em **Conectar minha IA**, escolha o site e a permissão, depois clique em **Gerar instrução** e **Copiar para a IA**. Cole a mensagem no chat privado do assistente. O link de uso único vale por 15 minutos. Em **Gerenciar sites → Como orientar a IA pelo MCP**, clique em **Copiar instruções para a IA** e envie o texto junto com a pauta. Esse segundo texto guia a tarefa editorial e não contém credenciais.
4. Para artigos estruturados e notas do Radar, a IA consulta as [regras de texto e imagem](docs/editorial/contrato.md#regras-de-qualidade), corrige os campos apontados pelo MCP e revisa a prévia. Você também pode [verificar a qualidade no painel](docs/como-usar.md#verificar-a-qualidade-no-painel).
5. O servidor do blog consulta `GET /api/v1/posts` durante a visita. O FastConteúdo identifica o site pelo par recebido e devolve apenas as publicações dele.

O GitHub e o Dokploy atualizam o software. A publicação de artigos funciona pela API.

## Onde configurar cada acesso

**No FastConteúdo**, o operador define o login da plataforma. Escolha uma senha exclusiva de pelo menos 12 caracteres.

```dotenv
ADMIN_USERNAME=operador
ADMIN_PASSWORD=
```

**No servidor de cada blog**, cole as três linhas geradas pelo painel. O endereço pode ser o mesmo em vários blogs. Cada um recebe um par diferente.

```dotenv
FASTCONTEUDO_URL=https://conteudo.exemplo.com/
FASTCONTEUDO_CLIENT_ID=
FASTCONTEUDO_CLIENT_SECRET=
```

**Na IA**, a [conexão por instrução](docs/como-usar.md#conectar-minha-ia) gera um acesso individual de leitura ou edição, revogável no painel. Para automações locais, o [adaptador MCP](#mcp-no-codex) usa a URL, o identificador editorial do site e o token de publicação. A renovação do par do blog preserva esse token.

> [!IMPORTANT]
> Instalação existente? [Faça backup e migre o acesso](docs/dokploy.md#atualizar-uma-instalação-existente) antes de trocar as credenciais. Uma instalação nova começa sem posts e traz os sites `pontok` e `biddinghand` sem credenciais.

## Primeiro post

### 1. Instale e inicie

Com Git, Node.js 24 e npm disponíveis, execute estes comandos na pasta onde deseja criar o projeto.

```sh
git clone https://github.com/mrpellegrino/fastconteudo.git
cd fastconteudo
npm --prefix backend ci
npm --prefix mcp ci
npm --prefix frontend ci
npm run setup
npm --prefix backend run start:dev
```

Em outro terminal, abra a pasta `fastconteudo` e inicie o painel.

```sh
npm --prefix frontend run dev
```

O comando `npm run setup` cria os arquivos de ambiente que faltam, gera uma senha para o usuário `admin` e prepara `mcp/uploads/`. Ele mantém as configurações que já existiam. A [saúde da API](http://127.0.0.1:3410/health) deve responder `{"status":"ok"}`.

<details>
<summary><strong>Alternativa com Docker Compose</strong> · API e painel na mesma porta</summary>

Depois de clonar o repositório, copie `.env.example` para `.env` na raiz. Preencha `ADMIN_USERNAME` e `ADMIN_PASSWORD`. Use um gerenciador de senhas para gerar e guardar uma senha exclusiva.

```sh
docker compose up -d --build
```

Abra [http://localhost:3410](http://localhost:3410) e entre com o usuário e a senha do `.env` da raiz. O Compose publica a porta apenas no próprio computador e persiste o acervo no volume `content`. O comando `docker compose down` preserva esse volume. A opção `-v` o apaga.

Se já estiver rodando o backend local, pare-o antes de usar o Compose na mesma porta. Para usar o adaptador local stdio com o Compose, configure `mcp/.env` com o ID editorial e o token MCP do site e a URL `http://127.0.0.1:3410`.

</details>

### 2. Publique um exemplo

Este teste usa Markdown no blog de demonstração. Para artigos nos temas reais do PontoK e da BiddingHand, use o [formato estruturado indicado pelo MCP](docs/editorial/contrato.md#campos-de-document).

1. Abra o [painel local](http://localhost:3411). Entre com `ADMIN_USERNAME` e `ADMIN_PASSWORD` de `backend/.env`. No Compose, use a porta e o arquivo da seção anterior.
2. Em **Gerenciar sites**, selecione **PontoK**. Na primeira configuração, escolha **Emitir ambos** e confirme. Se já houver credenciais ativas, use os valores guardados para preservar as integrações em uso.
3. Use **Copiar .env do site** e cole as três linhas em `.env.blog` na raiz do projeto. O Git ignora esse arquivo. Guarde o **Token MCP** separadamente em um gerenciador de segredos. Os segredos só aparecem na emissão.
4. Na biblioteca do **PontoK**, use o slug `primeiro-post`, um título, um resumo e alguns parágrafos em Markdown. Clique em **Salvar rascunho** e depois em **Publicar**.

Para ver a publicação em uma página de exemplo, mantenha a API aberta e execute em outro terminal com Node.js 24.

```sh
node --env-file=.env.blog docs/exemplos/blog.mjs
```

Abra [o blog local](http://127.0.0.1:3412/). Retire o post do ar e recarregue a página para conferir a mudança. O [código do exemplo](docs/exemplos/blog.mjs) consulta a API no servidor e envia o HTML ao navegador sem expor as credenciais.

> [!NOTE]
> Salvar como rascunho substitui a íntegra e retira um post publicado do ar. Para corrigir um artigo estruturado publicado sem interrupção, use `publish_revision` com autorização e a versão original. As imagens ficam públicas a partir do envio, inclusive em rascunhos.

## Dependências

| Componente | O que faz | Quando instalar |
| --- | --- | --- |
| Node.js 24 e npm | Executam a API, a compilação do painel e o adaptador MCP | Desenvolvimento local e máquina do MCP. A imagem Docker já inclui o Node |
| NestJS, Express e TypeScript | Servem a API, verificam as credenciais e validam os dados com `class-validator` e Zod | `npm --prefix backend ci` |
| lowdb 7 e disco local | O volume guarda posts em `posts.json` e cadastros em `sites.json` e conexões em `mcp-connections.json` | Incluídos no backend |
| Disco local, `file-type`, `sharp` e SHA-256 | Identificam e decodificam a imagem, conferem dimensões e integridade e guardam os bytes originais em `media/` | Incluídos no backend. Em produção, monte um volume persistente |
| React e Vite | Entregam o painel e as prévias dos posts | `npm --prefix frontend ci` |
| SDK do Model Context Protocol e Zod | Oferecem Streamable HTTP para acesso remoto e `stdio` local | `npm --prefix mcp ci` ou imagem Docker |
| Docker Compose ou Dokploy | Executam o painel e a API juntos com o [Dockerfile](Dockerfile) | Opcionais, conforme seu ambiente |
| Playwright e Google Chrome | Exercitam o painel em navegador real | Só para os testes de interface |

O backend funciona sem servidor de banco separado, Redis ou armazenamento de objetos. O lowdb carrega o banco na memória e regrava o arquivo a cada alteração. Mantenha **um único processo de API por volume** e faça backup de `posts.json`, `sites.json` e `media/` juntos.

## Skill editorial para qualquer blog

A [`fastconteudo-editorial`](skills/fastconteudo-editorial/SKILL.md) transforma o nicho do blog em uma pauta, um artigo revisado, uma capa e uma miniatura. Funciona sem instalar o CMS para quem quer começar com um rascunho local. Com o FastConteúdo conectado, a IA também consulta o acervo, evita pautas repetidas e segue o formato do site.

### Instalar no Codex

Cole este pedido em uma conversa com o Codex.

```text
Instale a skill fastconteudo-editorial do repositório público
https://github.com/mrpellegrino/fastconteudo
usando a pasta skills/fastconteudo-editorial da branch main.
```

Para instalação manual, copie a [pasta inteira](skills/fastconteudo-editorial) para `$CODEX_HOME/skills/fastconteudo-editorial`. Com a configuração padrão, o arquivo principal fica em `~/.codex/skills/fastconteudo-editorial/SKILL.md`. Mantenha `agents`, `references` e `scripts` ao lado dele. Abra uma nova conversa e procure `$fastconteudo-editorial`.

### Criar o primeiro artigo

Informe apenas o nicho para deixar a escolha da pauta com a IA.

```text
$fastconteudo-editorial Meu nicho é mercado imobiliário.
```

O Codex prepara um rascunho local em Markdown, com título, resumo, seções, exemplos, fontes usadas e sugestões de SEO. Você também pode pedir só a arte de uma matéria já escrita.

```text
$fastconteudo-editorial Meu nicho é mercado imobiliário. Gere só a capa e a
thumbnail para “O que observar na primeira visita a um apartamento”.
```

A [geração de imagens](skills/fastconteudo-editorial/references/capa-e-thumbnail.md) depende de um gerador no cliente de IA. O [exportador](skills/fastconteudo-editorial/scripts/preparar-imagens.mjs) usa Node.js 24 e `sharp` para preparar dois WebP. Sem medidas do tema, usa 1280 × 720 e 640 × 360. Se faltar `sharp`, execute `npm install --prefix . --no-save --no-package-lock sharp` dentro da pasta instalada da skill. Se faltar uma imagem necessária, a IA informa a pendência e suspende a publicação.

### Publicar e agendar

1. No painel, use [Conectar minha IA](docs/como-usar.md#conectar-minha-ia) para o site desejado. Escolha edição e publicação se quiser gravar. Guarde as credenciais fora dos pedidos.
2. Teste primeiro com um rascunho local. Para publicar, indique o site cadastrado e autorize o envio das imagens e a publicação. **O upload torna a imagem pública mesmo em rascunho.**
3. Em uma [tarefa agendada do Codex](docs/como-usar.md#preparar-a-rotina-diária), inclua o nicho, o ID do site, a frequência desejada e os limites de publicação. Configure o horário no agendador. No exemplo abaixo, troque o nicho e o site fictício `varanda` pelos do seu blog.

```text
$fastconteudo-editorial Meu nicho é jardinagem em apartamentos. Use apenas o
site varanda pelo MCP do FastConteúdo. Publique no máximo um artigo por dia.
Confira o acervo e os rascunhos. Se já houver artigo do dia, encerre.
Autorizo o envio da capa e da miniatura e a publicação após verificar
as fontes, validar o artigo e revisar a prévia. Informe a URL ou a pendência.
```

Nos [artigos estruturados](skills/fastconteudo-editorial/references/fastconteudo.md), a IA envia `media.cover` e `media.thumbnail` e verifica `validate_post` e `preview_post`. No Markdown simples, ela revisa localmente, usa `coverImage` e entrega a miniatura em arquivo separado. O tema do blog determina como as imagens aparecem.

## MCP no Codex

Para uma nova conexão, use [**Conectar minha IA**](docs/como-usar.md#conectar-minha-ia). O cliente precisa poder acessar as próprias configurações e usar MCP por Streamable HTTP com Bearer. A conexão de leitura oferece nove ferramentas. Edição e publicação oferece as 15. A instalação não publica conteúdo.

### Adaptador local por stdio

O adaptador roda na máquina em que o Codex executa suas tarefas. Ele pode usar uma API local ou a sua instalação remota por HTTPS.

O [guia de configuração do MCP](docs/como-usar.md#conectar-o-codex-por-mcp) inclui comandos para PowerShell, macOS e Linux e exemplos de instruções para criar, revisar e publicar um post.

```sh
npm --prefix mcp ci
```

Preencha `mcp/.env` na máquina do Codex. Se o arquivo ainda não existir, copie [mcp/.env.example](mcp/.env.example). Use em `FASTCONTEUDO_TOKEN` o **Token MCP** do site escolhido. Para produção, crie um arquivo separado `mcp/.env.production` com a URL HTTPS da instalação e os valores desse ambiente.

```dotenv
FASTCONTEUDO_URL=http://127.0.0.1:3410/
FASTCONTEUDO_SITE=pontok
FASTCONTEUDO_TOKEN=
```

Substitua os caminhos abaixo por caminhos absolutos no arquivo de configuração do Codex.

```toml
[mcp_servers.fastconteudo]
command = "node"
args = ["--env-file=C:/projetos/fastconteudo/mcp/.env", "C:/projetos/fastconteudo/mcp/src/server.mjs"]
```

Para produção, troque o arquivo de ambiente acima por `mcp/.env.production`. O MCP aceita a raiz do domínio ou o prefixo `/fastconteudo/`. Use a URL final, sem redirecionamentos. HTTP só funciona no próprio computador.

### As 15 ferramentas do CMS

| Tarefa | Ferramentas |
| --- | --- |
| Conhecer o site e as orientações editoriais | `get_site_config`, `get_editorial_guidelines` |
| Obter modelo abreviado, tipos de bloco e exemplos para adaptar | `get_post_template`, `get_available_blocks`, `get_block_schema` |
| Conferir o acervo, inclusive rascunhos | `list_posts`, `get_post` |
| Enviar mídia pública | `upload_image` |
| Verificar texto e imagens, receber correções e revisar a prévia sem gravar | `validate_post`, `preview_post` |
| Salvar um rascunho estruturado ou Markdown | `save_editorial_post`, `save_post` |
| Publicar, corrigir no ar ou voltar a rascunho | `publish_post`, `publish_revision`, `unpublish_post` |

Os artigos aceitam [dez tipos de bloco](docs/editorial/contrato.md#blocos-dos-artigos). Para experimentar sem gravar nem fazer upload, envie este pedido ao agente com o MCP do PontoK.

> Consulte get_site_config e get_editorial_guidelines. Obtenha um modelo pontok-v1 e os exemplos de callout e table. Monte uma seção sobre troca de turno com um destaque e uma tabela. Mostre os blocos e o que falta para a validação. Não envie imagens, não salve e não publique.

### Como a IA sabe o que corrigir

O agente recebe os critérios do formato em `qualityRules` nas ferramentas `get_editorial_guidelines` e `get_post_template`. Os exemplos são fictícios. Adapte os textos e substitua URLs de demonstração antes de publicar.

Se `validate_post` retornar `canPublish: false`, a IA encontra em `quality.issues` o campo, o problema e a correção sugerida. O MCP indica o próximo passo em `nextStep`. A IA corrige os erros, repete a validação e confere `preview_post`. Avisos permitem publicar. A publicação exige autorização. Uma tentativa recusada preserva o rascunho ou a versão no ar.

Veja o [exemplo de correção de título e capa](docs/editorial/contrato.md#corrigir-uma-proposta-pelo-mcp). A revisão editorial continua necessária para conferir fatos, fontes, direitos de uso, estética e originalidade visual.

Para uma rotina diária, agende a tarefa no cliente. Informe o canal, as fontes a conferir e quando ele pode publicar. O servidor só publica mediante uma chamada explícita.

## Como usar com outros blogs

Em **Gerenciar sites → Novo site**, informe o nome e o identificador editorial, como `meu-blog`. Clique em **Cadastrar e gerar chaves** e copie o `.env` do blog para o servidor dele. Trocar o identificador em uma rota não autoriza consultar os posts de outro site.

Para testar o acesso, salve o trecho abaixo em `consulta.mjs` e execute `node --env-file=.env.blog consulta.mjs`. Ele lista os posts do site associado ao par e busca o primeiro artigo, se houver.

```js
const { FASTCONTEUDO_URL, FASTCONTEUDO_CLIENT_ID: id, FASTCONTEUDO_CLIENT_SECRET: secret } = process.env
if (!id || !secret) throw new Error('Preencha o Client ID e o Client Secret do blog.')
const base = new URL(FASTCONTEUDO_URL)
if (!base.pathname.endsWith('/')) base.pathname += '/'
const authorization = 'Basic ' + Buffer.from(id + ':' + secret).toString('base64')

async function consultar(caminho) {
  const resposta = await fetch(new URL(caminho, base), {
    headers: { Authorization: authorization },
    cache: 'no-store',
    redirect: 'error',
  })
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status} ao consultar o FastConteúdo`)
  return resposta.json()
}

const { data, meta } = await consultar('api/v1/posts')
console.log(meta.total, data.map(post => post.title))
if (data.length) {
  const { site, slug } = data[0]
  const post = await consultar(`api/v1/posts/${site}/${slug}`)
  const capa = post.coverImage && new URL(post.coverImage.slice(1), base).href
  console.log(post.title, post.editorial?.document ?? post.content, capa)
}
```

Em produção, use uma base HTTPS de confiança, como `https://conteudo.exemplo.com/` ou `https://www.exemplo.com/fastconteudo/`. O trecho preserva o prefixo ao resolver a capa. Mantenha as credenciais no servidor, fora de URLs, de variáveis `VITE_*` ou `NEXT_PUBLIC_*` e do JavaScript enviado ao navegador.

- **Site estático** — uma integração inicial precisa levar a busca dos posts para o momento da visita. Atualize também as rotas, os metadados e o sitemap. Uma busca feita só durante o build continua exigindo deploy a cada mudança.
- **Formatos próprios** — os modelos `pontok-v1`, `pontok-radar-v1` e `biddinghand-v1` preservam os campos dos blogs originais. Renderize `editorial.document` e os blocos opcionais de cada seção na ordem recebida para manter fontes, tabelas, legendas e chamadas. Consulte o [contrato editorial](docs/editorial/contrato.md) e a [análise de 92 artigos e 8 notas](docs/editorial/analise.md).
- **Gestão de acesso** — o painel permite editar nomes e gerenciar o par do blog e o token MCP separadamente. Consulte o [guia de gestão](docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves) e o [contrato da API de sites](docs/api.md#cadastro-de-sites).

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

O FastConteúdo é distribuído sob a [licença ISC](LICENSE), aplicada ao código da raiz, backend, frontend, MCP e à skill editorial. As dependências de terceiros mantêm suas próprias licenças.
