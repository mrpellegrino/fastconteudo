# Como usar o FastConteúdo

Neste guia você vai salvar um rascunho, publicá-lo e abrir o artigo em um blog que consulta a API a cada visita. Depois vai retirar o artigo do ar sem editar arquivos do site. O exercício usa um banco local e conteúdo fictício.

| O que você quer fazer? | Comece aqui |
| --- | --- |
| Testar no seu computador | [Preparar a instalação](#preparar-a-instalação) |
| Usar um servidor que já está no ar | [Entrar no painel](#entrar-no-painel) |
| Escrever, publicar, corrigir ou retirar um post | [Usar o painel](#usar-o-painel) |
| Ver o resultado sem alterar seu site | [Rodar o blog de demonstração](#rodar-o-blog-de-demonstração) |
| Enviar pelo assistente | [Conectar o Codex por MCP](#conectar-o-codex-por-mcp) |
| Enviar fotos, legendas, tabelas ou fontes | [Escolher o formato e enviar a capa](#escolher-o-formato-e-enviar-a-capa) |
| Automatizar e conectar seu site | [Preparar a rotina diária](#preparar-a-rotina-diária) · [Integrar o blog real](#integrar-o-blog-real) |
| Resolver um problema | [Diagnóstico rápido](#diagnóstico-rápido) |

## Preparar a instalação

Escolha **uma** das opções abaixo. Para o exercício completo, use Git, Node.js 24 e npm. Execute cada comando na raiz da sua cópia do projeto, inclusive ao abrir outro terminal.

### Opção A · Node.js

No primeiro terminal, instale e inicie a API.

```sh
git clone https://github.com/mrpellegrino/fastconteudo.git
cd fastconteudo
npm --prefix backend ci
npm --prefix frontend ci
npm run setup
npm --prefix backend run start:dev
```

Mantenha esse processo aberto. No segundo terminal, entre na mesma pasta `fastconteudo` e inicie o painel.

```sh
npm --prefix frontend run dev
```

Abra [a verificação de saúde](http://127.0.0.1:3410/health). O resultado esperado é `{"status":"ok"}`. Nas próximas vezes, basta iniciar os dois processos. O setup preserva arquivos de ambiente existentes.

### Opção B · Docker Compose

Se você já usa Docker, clone o projeto e copie [`.env.example`](../.env.example) para `.env` na raiz. Defina `ADMIN_TOKEN` com uma chave aleatória de pelo menos 32 caracteres. Use um gerenciador de senhas para gerar e guardar a chave.

```sh
docker compose up -d --build
docker compose ps
```

O painel e a API dividem a porta 3410. O volume `content` guarda os posts e imagens. Para parar, use `docker compose down`. A opção `-v` apaga o volume. O blog de demonstração e o adaptador MCP usam Node.js 24 no computador em que forem executados.

### Opção C · Servidor com HTTPS

Para colocar a sua cópia na internet, siga [GitHub e Dokploy](dokploy.md). Monte um volume persistente em `/data`, configure uma chave exclusiva de produção e mantenha uma réplica. Use uma instalação de teste para experimentar os exemplos antes de escrever na produção.

## Entrar no painel

| Instalação | Onde abrir | Onde encontrar a chave |
| --- | --- | --- |
| Node local | [localhost:3411](http://localhost:3411) | `ADMIN_TOKEN` em `backend/.env` |
| Compose local | [localhost:3410](http://localhost:3410) | `ADMIN_TOKEN` em `.env` na raiz |
| Servidor | A URL HTTPS da sua instância, incluindo `/fastconteudo/` se configurado | `ADMIN_TOKEN` definido pelo operador no servidor |

Aguarde **Serviço disponível**. No campo **Chave de acesso**, cole apenas o valor, sem `ADMIN_TOKEN=` nem `Bearer`. Clique em **Entrar**. Ao sair ou recarregar a página, será necessário informar a chave novamente.

A mesma chave administra os dois canais da instância. Guarde-a fora do Git, de conversas e do código do blog. Os leitores usam a API pública sem chave.

## Usar o painel

### Salvar o primeiro rascunho

Escolha **PontoK**. O nome identifica o canal local `pontok`. O outro canal é `biddinghand`. Em sua própria instalação você pode associá-los aos seus dois blogs sem criar contas externas.

Em **Novo post**, preencha os campos do [exemplo completo](exemplos/markdown.json).

| Campo | Exemplo |
| --- | --- |
| Slug | `primeiro-post` |
| Título | Como organizar a troca de turno? |
| Resumo | Três informações ajudam a equipe seguinte a retomar o trabalho sem perder uma entrega. |
| Conteúdo | Copie os três parágrafos abaixo. |
| Tags, separadas por vírgula | `equipe,rotina` |
| Capa | Opcional no Markdown. Para o primeiro teste, pode deixar em branco. |

```text
Antes de encerrar o turno, registre o que ficou pendente, quem vai acompanhar e qual é o prazo.

Exemplo de passagem de turno

A entrega de papel chega às 9h. A equipe da manhã deve conferir os dois pacotes e avisar a recepção quando o material estiver disponível.
```

O slug é o trecho estável do endereço do artigo. Use letras minúsculas sem acentos, números e hífens. Se `primeiro-post` já existir nesse canal, escolha outro slug e substitua-o nas URLs do exercício. O par **canal + slug** identifica o documento. Reutilizar esse par pode substituir o conteúdo existente.

Clique em **Salvar rascunho**. O cartão aparece em **Seus posts** com o estado **Rascunho**. Abra [o detalhe público](http://127.0.0.1:3410/api/v1/posts/pontok/primeiro-post). O retorno `404` é esperado enquanto o texto estiver em revisão.

![Painel do FastConteúdo com o canal PontoK selecionado, o rascunho salvo e o botão Publicar no cartão](guia/painel.png)

### Publicar e corrigir

- **Publicar** libera a última versão salva. Reabra [o detalhe](http://127.0.0.1:3410/api/v1/posts/pontok/primeiro-post) e a [lista de publicados](http://127.0.0.1:3410/api/v1/posts?site=pontok). Confira o título, o resumo e o campo `content` do detalhe.
- **Editar** abre um post Markdown. Salve as alterações antes de publicar. O slug fica bloqueado na edição.
- **Ver prévia** abre um documento estruturado. Use **Imagens e textos alternativos** para conferir as variantes disponíveis. Faça alterações estruturadas pelo MCP ou pela [API administrativa](api.md#administração).
- **Limpar** deixa o formulário pronto para outro texto. **Novo post** faz isso ao sair da prévia. O registro salvo continua na biblioteca.
- **Retirar do ar** devolve o texto para rascunho. A API pública volta a responder `404` no detalhe. É possível publicar novamente com o mesmo slug.

> [!WARNING]
> Salvar uma edição de um artigo publicado também o retira do ar até a republicação. Não há histórico de revisões. Se precisar manter a página disponível durante uma revisão longa, prepare a nova versão fora do post publicado. Guarde uma cópia do original antes da substituição.

## Rodar o blog de demonstração

Deixe a API ligada. Se retirou o post no passo anterior, publique-o novamente. Em outro terminal, na raiz do projeto, execute o [exemplo de leitura pública](exemplos/blog.mjs).

```sh
node docs/exemplos/blog.mjs
```

1. Acesse [o blog local](http://127.0.0.1:3412/) e clique em **Como organizar a troca de turno?**.
2. Mantenha [o artigo](http://127.0.0.1:3412/blog/primeiro-post/) aberto. No painel, clique em **Retirar do ar**.
3. Recarregue o artigo. A página agora mostra **Post indisponível**. A lista também deixa de exibi-lo.
4. Clique em **Publicar** no painel e recarregue a página do artigo. O conteúdo volta sem reiniciar o blog nem fazer deploy.

![O mesmo artigo entregue pela API e exibido no blog de demonstração com título, resumo e texto](guia/artigo.png)

O exemplo usa apenas o Node.js, escuta no computador local na porta 3412 e consulta a API sem chave. Ele pagina dez itens por vez e mostra o conteúdo como texto simples. Para testar outro canal ou uma instância remota, pare o exemplo com `Ctrl+C` e execute **um** dos comandos a seguir. Substitua o domínio de exemplo pela sua URL.

```sh
node docs/exemplos/blog.mjs biddinghand
node docs/exemplos/blog.mjs pontok https://conteudo.example.org/fastconteudo/
```

## Conectar o Codex por MCP

O adaptador MCP é um programa local que o Codex inicia para conversar com a API. Ele precisa estar instalado na máquina ou ambiente que executa a tarefa. Se você usa apenas o painel, esta etapa é opcional.

### 1. Preparar o adaptador

```sh
npm --prefix mcp ci
```

- **Node local** — `npm run setup` já criou `mcp/.env` com a URL local e a chave correspondente na primeira instalação.
- **Compose local** — copie [`mcp/.env.example`](../mcp/.env.example) para `mcp/.env` e use a mesma chave do Compose.
- **Servidor** — copie o modelo para `mcp/.env.production` e preencha-o localmente. Defina `FASTCONTEUDO_URL` com a URL final HTTPS e `FASTCONTEUDO_TOKEN` com o valor de `ADMIN_TOKEN` dessa instância.

O endereço deve terminar na raiz do domínio ou em `/fastconteudo/`. Não acrescente `/admin`, `/api/v1` ou `/mcp`. O adaptador recusa redirecionamentos e só permite HTTP no próprio computador.

### 2. Registrar e verificar

Se usa a CLI do Codex, escolha o comando do seu terminal. Os exemplos usam a configuração local e registram o nome `fastconteudo-local` para distingui-lo da produção.

**PowerShell**, na raiz do projeto

```powershell
$raiz = (Get-Location).Path
codex mcp add fastconteudo-local -- node "--env-file=$raiz/mcp/.env" "$raiz/mcp/src/server.mjs"
codex mcp list
```

**macOS ou Linux**, na raiz do projeto

```sh
codex mcp add fastconteudo-local -- node "--env-file=$PWD/mcp/.env" "$PWD/mcp/src/server.mjs"
codex mcp list
```

Para produção, use um nome distinto, como `fastconteudo-producao`, e o caminho para `mcp/.env.production`. Se preferir editar a configuração, veja o [exemplo TOML](../README.md#mcp-no-codex) e a [documentação do Codex sobre MCP](https://developers.openai.com/codex/mcp/). Escolha apenas uma forma de registro por ambiente.

Em uma sessão com o MCP disponível, teste uma consulta sem escrita.

> Use somente o MCP fastconteudo-local. Com list_posts, liste os posts do site pontok na página 1. Traga título, slug e estado. Não faça alterações.

Se a resposta trouxer uma lista vazia, confira o canal, o ambiente e o total de registros. A listagem administrativa inclui rascunhos. O comando `codex mcp list` confirma o cadastro, enquanto a chamada `list_posts` confirma que o adaptador conseguiu acessar a API.

### 3. Criar e conferir pelo Codex

> No MCP fastconteudo-local, consulte get_post para o site biddinghand e o slug teste-atendimento. Se já existir, preserve o conteúdo e me avise. Só crie se a consulta retornar 404. Use save_post para escrever um rascunho Markdown com um exemplo de confirmação de pedido. Releia com get_post e me mostre o título, o resumo e o texto. Aguarde minha revisão.

Abra **BiddingHand** no painel e confira o cartão. Se o painel já estava aberto, alterne para outro canal e volte para atualizar a lista. Depois da revisão, publique pelo botão do cartão ou envie uma instrução explícita.

> Pelo MCP fastconteudo-local, publique somente o post biddinghand/teste-atendimento com publish_post. Confira no detalhe público se o título e o conteúdo correspondem ao rascunho aprovado.

Use `unpublish_post` com o mesmo canal e slug para retirar o texto. Em caso de falha de conexão, consulte o estado com `get_post` antes de repetir a gravação.

## Escolher o formato e enviar a capa

Os arquivos abaixo são argumentos das ferramentas MCP. Os dados, links e fontes dos exemplos são fictícios. Substitua-os antes de usar em um site real.

| Exemplo | Ferramenta | O que ele demonstra |
| --- | --- | --- |
| [Post simples](exemplos/markdown.json) | `save_post` | Título, resumo, corpo Markdown, tags e capa opcional |
| [Artigo PontoK](exemplos/pontok.json) | `save_editorial_post` | Datas, seções, checklist, fontes, busca e relacionados |
| [Nota do Radar](exemplos/radar.json) | `save_editorial_post` | Veículo, autoria, link e aplicação prática. Pode ser enviada sem imagem |
| [Guia BiddingHand](exemplos/biddinghand.json) | `save_editorial_post` | Tabela, diálogo, mensagem, fonte e chamada para o produto |

O Radar é o caminho mais curto para testar um documento estruturado sem preparar uma imagem. Em uma sessão aberta na pasta deste projeto, experimente o pedido abaixo.

> Use somente fastconteudo-local. Leia docs/exemplos/radar.json. Confira se já existe um post com o mesmo site e slug. Se a consulta retornar 404, passe o JSON para save_editorial_post, confirme com get_post e mantenha a nota como rascunho. Se houver qualquer outro erro, pare e descreva o problema.

### Imagens e legendas

1. Separe um arquivo PNG, JPEG ou WebP de até 5 MiB. Use um nome simples como `capa.webp`, sem espaços ou subpastas. Coloque-o em `mcp/uploads/` na máquina do adaptador. Crie a pasta se necessário. Para usar outra pasta, defina o caminho absoluto em `FASTCONTEUDO_IMAGE_DIR`.
2. Chame `upload_image` com `{"filename":"capa.webp"}`. O retorno contém `url`, `width` e `height`. O campo `url` começa com `/media/`. Preserve esse caminho relativo ao salvar.
3. No Markdown, copie apenas o valor de `url` para `coverImage`. Nos dois exemplos de artigo estruturado, substitua `SUBSTITUA_PELA_URL_DO_UPLOAD` e as dimensões por **todos os três valores** do upload em `media.cover`.
4. Escreva o texto alternativo em `alt`, a legenda em `caption` e o crédito em `credit`. Atualize ou remova `sourceName` conforme o arquivo. Se a imagem for apenas decorativa, use `decorative: true` e `alt: ""`. Para uma miniatura distinta, faça outro upload e preencha `media.thumbnail`.
5. Salve o documento, releia-o e abra **Ver prévia** no painel. Confira os recortes, as fontes, as tabelas e a ordem das seções antes de publicar.

Se você já separou uma imagem de teste que pode ficar pública, experimente este pedido ao Codex.

> Use apenas fastconteudo-local. Leia docs/exemplos/biddinghand.json e confira o par site e slug com get_post. Prossiga apenas se receber HTTP 404. Envie capa.webp com upload_image. Use a URL, a largura e a altura retornadas em media.cover. Preserve a estrutura do guia e salve com save_editorial_post. Confira o resultado com get_post e me mostre a capa, o texto alternativo, a legenda e o crédito para revisão. Mantenha o post como rascunho.

> [!IMPORTANT]
> A imagem fica pública no momento do envio, mesmo se o post for um rascunho. Retirar o texto do ar não revoga a URL do arquivo. Use apenas imagens próprias para divulgação.

### Usar os mesmos exemplos pela API

Ao enviar por HTTP, coloque `site` e `slug` na rota e remova esses dois campos **do nível superior** do JSON. Preserve `document.slug` nos formatos que o incluem. Envie o restante do objeto com o cabeçalho de autorização no servidor.

| Formato | Rota administrativa |
| --- | --- |
| Markdown | `PUT /admin/posts/{site}/{slug}` |
| Artigo ou Radar | `PUT /admin/posts/{site}/{slug}/editorial` |
| Publicar após revisão | `POST /admin/posts/{site}/{slug}/publish` |
| Voltar a rascunho | `POST /admin/posts/{site}/{slug}/unpublish` |

Para atualizar um artigo, leia primeiro a versão integral e preserve o formato, os campos opcionais, a mídia e a ordem. O PUT substitui o documento inteiro. A [referência HTTP](api.md) descreve autenticação, limites e paginação. O [contrato editorial](editorial/contrato.md) detalha os campos por formato.

## Preparar a rotina diária

O agendamento fica no cliente que executa o Codex. Selecione a pasta de trabalho, o horário, o fuso e um ambiente com acesso ao MCP, à pasta de imagens e à rede. Faça uma execução manual no ambiente de teste antes de ativar a recorrência.

**Modelo de instrução para gerar rascunhos**

> Use apenas o MCP fastconteudo-local e o canal pontok. Consulte os posts recentes e escolha uma pauta inédita sobre organização da equipe. Registre as fontes verificadas. Se faltarem fontes ou houver conflito com um artigo existente, avise e encerre sem gravar. Use um slug estável, confira com get_post e só crie após um 404. Salve um rascunho Markdown com save_post, confira o documento gravado e informe o canal, o slug e as fontes. Deixe a publicação para revisão manual. Não altere arquivos do site nem faça push.

Para publicação automática, indique expressamente o canal de destino, os critérios de qualidade e quando chamar `publish_post`. Valide o retorno público em seguida. Uma tarefa antiga que ainda escreve nos arquivos do blog precisa ser adaptada. Instalar o MCP não muda as instruções existentes.

## Integrar o blog real

1. Defina qual canal alimenta cada site. Os dois nomes disponíveis são `pontok` e `biddinghand`. Veja [como personalizar os canais](api.md#personalizar-os-canais) no seu fork.
2. Na página de listagem, consulte `GET /api/v1/posts?site=pontok&page=1&pageSize=20`. Percorra as páginas até `meta.total`. Para separar as notas do Radar, use o filtro `format=pontok-radar-v1`. Para listar apenas artigos nativos do PontoK, use `format=pontok-v1`.
3. Na página de um artigo, consulte `GET /api/v1/posts/{site}/{slug}` durante a requisição. Use `content` para Markdown e `editorial.document` com `editorial.media` no template de cada formato estruturado. O blog de demonstração mostra texto simples para facilitar o teste.
4. Preserve as URLs do seu site, inclusive o caminho das imagens. Para uma base com prefixo, use `new URL(caminho.slice(1), base)` para caminhos iniciados por `/media/`. A base deve terminar em barra. Consultas públicas dispensam a chave administrativa.
5. Gere título, descrição, URL canônica, imagem de compartilhamento e sitemap a partir das publicações atuais. Se o site hoje só consulta os dados durante o build, a leitura dinâmica precisa de uma adaptação inicial.
6. Teste a página inicial, a lista, o artigo e a retirada do ar. Confira no celular e no computador. Defina como o site responde quando a API falhar e por quanto tempo um cache pode atrasar as mudanças.

Ao migrar um acervo existente, faça backup, mantenha os slugs e valide uma amostra de cada formato antes da troca. Compare texto, créditos, links, datas, capas e ordem. A instalação começa vazia e não importa os repositórios dos blogs automaticamente.

## Diagnóstico rápido

| Sintoma | O que fazer |
| --- | --- |
| Painel mostra **Serviço indisponível** | Confira `/health`, a porta e a URL base. No desenvolvimento use o painel em `localhost:3411` com a API na porta 3410. |
| Chave inválida ou HTTP 401 | Confira se painel, MCP e API usam o mesmo ambiente. No Compose a chave vem do arquivo da raiz. Depois de trocar uma chave, reinicie os processos que a carregaram. |
| HTTP 400 ao salvar | Verifique o canal, o slug e os campos. Em artigos estruturados confira as dimensões da imagem e se o slug da rota corresponde ao documento. |
| HTTP 404 no detalhe público | Consulte `get_post` no mesmo canal. Confirme o slug e se o estado é `published`. |
| HTTP 409 | O endereço já pertence a outro formato. Abra o original ou escolha um slug novo. |
| HTTP 429 | Aguarde a janela de um minuto e reduza a frequência das chamadas administrativas. O limite é 120 por minuto por IP. |
| O blog exibe uma versão antiga | Verifique o detalhe público, o cache do site e se a consulta ainda ocorre somente no build. |
| A capa aparece no painel e falha no site | Confirme a base pública e o prefixo de `/media/`. Se o navegador buscar os arquivos de outro domínio por JavaScript ou canvas, confira `CORS_ORIGINS`. |
| Os posts somem após reiniciar | Confira qual `DATA_DIR` ou volume o processo montou. Preserve o volume original antes de fazer qualquer restauração. |

Para manter o serviço, use uma única API por volume e faça cópias consistentes de `posts.json` e `media/`. O [guia de operação](dokploy.md#backup-e-reversão) descreve como proteger e testar a restauração.

[Voltar ao README](../README.md) · [API](api.md) · [Formatos editoriais](editorial/contrato.md) · [Deploy](dokploy.md)
