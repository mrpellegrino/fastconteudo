# Como usar o FastConteúdo

Neste guia você vai configurar as chaves de um site, salvar um rascunho, publicá-lo e abrir o artigo em um blog que consulta a API a cada visita. Depois vai retirar o artigo do ar sem editar arquivos do site. O exercício usa um banco local e conteúdo fictício.

| O que você quer fazer? | Comece aqui |
| --- | --- |
| Testar no seu computador | [Preparar a instalação](#preparar-a-instalação) |
| Usar um servidor que já está no ar | [Entrar no painel](#entrar-no-painel) |
| Cadastrar um blog ou emitir, renovar e revogar chaves | [Gerenciar sites](#cadastrar-um-site-e-gerenciar-chaves) |
| Escrever, publicar, corrigir ou retirar um post | [Usar o painel](#usar-o-painel) |
| Ver o resultado sem alterar seu site | [Rodar o blog de demonstração](#rodar-o-blog-de-demonstração) |
| Conectar uma nova IA por mensagem | [Conectar minha IA](#conectar-minha-ia) |
| Orientar a IA para criar ou revisar conteúdo | [Copiar instruções no painel](#orientar-a-ia-pelo-painel) |
| Ver por que a publicação foi bloqueada | [Verificar a qualidade no painel](#verificar-a-qualidade-no-painel) · [Corrigir pelo MCP](editorial/contrato.md#corrigir-uma-proposta-pelo-mcp) |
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
npm --prefix mcp ci
npm --prefix frontend ci
npm run setup
npm --prefix backend run start:dev
```

Mantenha esse processo aberto. No segundo terminal, entre na mesma pasta `fastconteudo` e inicie o painel.

```sh
npm --prefix frontend run dev
```

Abra [a verificação de saúde](http://127.0.0.1:3410/health). O resultado esperado é `{"status":"ok"}`. Nas próximas vezes, basta iniciar os dois processos. Na primeira instalação, o setup grava o usuário `admin` e uma senha aleatória em `backend/.env`. Ele preserva arquivos de ambiente existentes. Ao atualizar de uma versão anterior, preencha o login nesse arquivo antes de executar o setup.

### Opção B · Docker Compose

Se você já usa Docker, clone o projeto e copie [`.env.example`](../.env.example) para `.env` na raiz. Defina `ADMIN_USERNAME` e `ADMIN_PASSWORD`. Use um gerenciador de senhas para gerar e guardar uma senha exclusiva de pelo menos 12 caracteres.

```sh
docker compose up -d --build
docker compose ps
```

O painel e a API dividem a porta 3410. O volume `content` guarda sites, posts e imagens. Para parar, use `docker compose down`. A opção `-v` apaga o volume. O blog de demonstração e o adaptador MCP usam Node.js 24 no computador em que forem executados.

### Opção C · Servidor com HTTPS

Para colocar a sua cópia na internet, siga [GitHub e Dokploy](dokploy.md). Monte um volume persistente em `/data`, configure um login exclusivo de produção e mantenha uma réplica. Use uma instalação de teste para experimentar os exemplos antes de escrever na produção.

## Entrar no painel

Use o usuário e a senha configurados **no FastConteúdo**. Para o teste local com Node, use os valores já gerados pelo setup.

| Instalação | Onde abrir | Onde configurar o login |
| --- | --- | --- |
| Node local | [localhost:3411](http://localhost:3411) | `backend/.env`, criado pelo setup |
| Compose local | [localhost:3410](http://localhost:3410) | `.env` na raiz |
| Servidor | A URL HTTPS da sua instância, incluindo `/fastconteudo/` se configurado | [Variáveis de execução da aplicação](dokploy.md#variáveis-de-execução) |

```dotenv
ADMIN_USERNAME=operador
ADMIN_PASSWORD=
```

Se for definir o login manualmente, escolha um usuário de até 128 caracteres e uma senha de 12 a 1024 caracteres. Após mudar as variáveis, reinicie o serviço. No Compose, recrie o contêiner com `docker compose up -d`.

Aguarde **Serviço disponível**. Em **Usuário** e **Senha**, digite apenas os valores e clique em **Entrar**. A sessão administrativa permite gerenciar todos os sites. Ela dura até 8 horas. O painel usa a memória da página, por isso é preciso entrar de novo ao recarregar. Clique em **Sair** para invalidar a sessão.

## Cadastrar um site e gerenciar chaves

**Para acompanhar este tutorial**, abra **Gerenciar sites** e escolha **PontoK** no campo **Site**. Os cadastros `pontok` e `biddinghand` já existem e começam sem credenciais. Clique em **Emitir ambos** e depois em **Confirmar**. Use os valores guardados caso já existam credenciais ativas.

![Gestão de sites com os controles do par de leitura e do token MCP](guia/sites.png)

**Para integrar seu próprio blog**, clique em **Novo site**. Informe o **Nome do site**, como `Meu Blog`, e um **Identificador** único, como `meu-blog`. Use de 1 a 64 caracteres em grupos de letras minúsculas sem acentos e números separados por hífen. Clique em **Cadastrar e gerar chaves**. O site fica disponível no painel imediatamente.

O identificador editorial `meu-blog` é permanente. O FastConteúdo gera o **Client ID** ao cadastrar o site e o substitui quando você renova o par de leitura. O endereço e os posts do blog permanecem os mesmos.

### Guardar e usar as credenciais

1. Clique em **Copiar .env do site** e cole as três linhas no ambiente privado do servidor do blog. Para este tutorial, salve-as na raiz do projeto em `.env.blog`. Se o navegador bloquear a cópia, use **Mostrar Client Secret** e preencha os três valores manualmente.
2. Se for usar o adaptador local stdio, use **Copiar Token MCP** e guarde esse valor separadamente para configurar o [adaptador MCP](#conectar-o-codex-por-mcp).
3. Depois de guardar os segredos, clique em **Já guardei**. O painel exibe o Client Secret e o token MCP apenas ao emiti-los. A **URL dos posts** e o Client ID continuam disponíveis para consulta.

| Destino | Credenciais | Acesso |
| --- | --- | --- |
| Servidor do blog | Client ID e Client Secret | Ler somente as publicações desse site |
| Adaptador MCP do Codex | Token MCP | Consultar rascunhos, enviar imagens, editar, publicar e retirar posts do site |
| Painel do operador | Usuário e senha | Gerenciar sites, credenciais e todos os posts |

Mantenha os segredos fora de URLs, do Git, de chats, de variáveis públicas como `VITE_*` e `NEXT_PUBLIC_*` e de todo código enviado ao navegador. O blog entrega ao leitor o HTML já montado. Abrir a URL da API diretamente sem credenciais resulta em HTTP 401.

### Editar e desativar uma chave

- Em **Editar site**, ajuste o nome e clique em **Salvar alterações**.
- Se perdeu o segredo do blog, clique em **Renovar par do site** e atualize o ambiente desse servidor. Para interromper a leitura, use **Revogar par do site**.
- Para trocar somente a credencial de publicação, clique em **Renovar token MCP**. **Revogar token MCP** interrompe a automação sem afetar a leitura do blog.
- Use **Renovar ambos** ou **Revogar ambos** para alterar os dois acessos. Confirme a ação e atualize os processos que usam os valores alterados.

> [!IMPORTANT]
> A troca vale imediatamente. Em instalações que ainda usam API Key, siga a [migração de credenciais](../backend/migrations/004-clients.md) para manter os blogs em funcionamento durante a transição.

Para revogar uma IA instalada por instrução, use [Conexões do site](#prazo-e-revogação). Renovar ou revogar as chaves manuais mantém essas conexões.

## Usar o painel

### Salvar o primeiro rascunho

Escolha **PontoK**. Se preferir usar um site que acabou de cadastrar, substitua `pontok` pelo identificador dele nas instruções e use as chaves correspondentes.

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

Clique em **Salvar rascunho**. O cartão aparece em **Seus posts** com o estado **Rascunho**. Enquanto o texto estiver em revisão, a consulta de detalhe do blog com o par correto retorna `404`.

![Painel do FastConteúdo com o canal PontoK selecionado, o rascunho salvo e o botão Publicar no cartão](guia/painel.png)

### Publicar e corrigir

- **Publicar** libera a última versão salva quando ela atende às regras do formato. Confira a lista e o artigo pelo [blog de demonstração](#rodar-o-blog-de-demonstração).
- **Editar** abre um post Markdown. Salve as alterações antes de publicar. O slug fica bloqueado na edição.
- **Ver prévia** abre um documento estruturado. Use **Imagens e textos alternativos** para conferir as variantes disponíveis. Faça alterações estruturadas pelo MCP ou pela [API administrativa](api.md#administração).
- **Limpar** deixa o formulário pronto para outro texto. **Novo post** faz isso ao sair da prévia. O registro salvo continua na biblioteca.
- **Retirar do ar** devolve o texto para rascunho. A consulta de detalhe com o par de leitura volta a responder `404`. É possível publicar novamente com o mesmo slug.

> [!WARNING]
> Salvar como rascunho retira a versão publicada do ar. Para corrigir um documento estruturado publicado, use `publish_revision` com autorização e a versão lida. O CMS não mantém histórico de revisões. Guarde uma cópia do original.

### Verificar a qualidade no painel

1. Selecione o site e localize um artigo estruturado ou uma nota do Radar em **Seus posts**. O editor Markdown simples tem um fluxo próprio.
2. Clique em **Ver prévia** e depois em **Verificar qualidade**. A consulta mantém o conteúdo e o estado da publicação. Confira as contagens de palavras, seções e caracteres do título e do resumo.
3. Em **Corrija antes de publicar**, veja o campo, a orientação e, quando disponíveis, os valores atual e esperado. Cada **Erro** bloqueia a publicação. Um **Aviso** é uma recomendação.
4. Para corrigir, informe ao agente o site e o slug. Peça que releia o documento por `get_post` e siga o [passo a passo de correção](editorial/contrato.md#corrigir-uma-proposta-pelo-mcp). Depois da gravação, reabra a prévia e verifique novamente.

Se tentar **Publicar** com erros de qualidade, o cartão mostra o relatório e o rascunho continua salvo. Mesmo com **Sem impedimentos para publicar**, revise a veracidade do texto, as fontes, os direitos de uso, a estética, o recorte e a originalidade visual das imagens.

## Rodar o blog de demonstração

Deixe a API ligada. Se retirou o post no passo anterior, publique-o novamente. Confira o arquivo `.env.blog` na raiz do projeto. Ele deve conter as três linhas que você copiou do painel com o Client ID e o Client Secret preenchidos. A URL aponta para a base da API. A lista de posts será consultada pelo próprio exemplo.

```dotenv
FASTCONTEUDO_URL=http://127.0.0.1:3410/
FASTCONTEUDO_CLIENT_ID=
FASTCONTEUDO_CLIENT_SECRET=
```

O Git ignora esse arquivo. Cole os valores em um editor local para mantê-los fora do histórico de comandos. Em outro terminal, inicie o [servidor do exemplo](exemplos/blog.mjs).

```sh
node --env-file=.env.blog docs/exemplos/blog.mjs
```

1. Acesse [o blog local](http://127.0.0.1:3412/) e clique em **Como organizar a troca de turno?**.
2. Mantenha [o artigo](http://127.0.0.1:3412/blog/pontok/primeiro-post/) aberto. No painel, clique em **Retirar do ar**.
3. Recarregue o artigo. A página agora mostra **Post indisponível**. A lista também deixa de exibi-lo.
4. Clique em **Publicar** no painel e recarregue a página do artigo. O conteúdo volta sem reiniciar o blog nem fazer deploy.

![O mesmo artigo entregue pela API e exibido no blog de demonstração com título, resumo e texto](guia/artigo.png)

O exemplo usa Node.js, escuta na porta 3412 do computador local, pagina dez itens por vez e mostra o conteúdo como texto simples. A API identifica o acervo pelo par Client ID e Client Secret. A lista devolve `site` e `slug` para o exemplo montar os links de cada artigo.

Para testar outro site ou uma instalação remota, pare com `Ctrl+C`, troque as três linhas em `.env.blog` e execute o mesmo comando. Variáveis já definidas no ambiente do processo têm prioridade sobre o arquivo. Use a URL HTTPS final da instalação remota, incluindo `/fastconteudo/` se necessário.

## Conectar minha IA

Para configurar uma IA nova, você só precisa enviar **uma mensagem privada**. Cada conexão vale para um site e um aplicativo. O cliente deve conseguir abrir o link, fazer a ativação e salvar um servidor MCP com Streamable HTTP e autenticação Bearer. A imagem Docker inclui o servidor MCP.

1. Entre no painel e clique em **Conectar minha IA**. O mesmo botão aparece em **Gerenciar sites**.
2. Confira **Site**, dê um nome ao acesso, como “Codex da redação”, e escolha a duração de 30, 90 ou 365 dias.
3. Mantenha **Somente leitura** para consultas a posts e rascunhos, orientação, validação e prévia. Se a IA também precisar enviar imagens, criar, editar, retirar ou publicar posts, escolha **Edição e publicação**.
4. Clique em **Gerar instrução** e **Copiar para a IA**. Cole a mensagem inteira no chat privado do aplicativo escolhido, incluindo a parte do link após `#`. Se a cópia automática falhar, use **Mostrar instrução** e copie o texto selecionado.
5. A IA consulta as instruções, ativa o acesso, salva a conexão em seu perfil e confere o site com `get_site_config`. Se o aplicativo pedir permissão ou precisar reiniciar, conclua essa etapa e peça à IA que confirme o site e a permissão. O teste não publica conteúdo.

![Tela de conexão com site, nome, prazo e níveis de acesso](guia/conectar-ia.png)

O guia orienta a configuração de [Codex](https://developers.openai.com/codex/mcp/), [Claude Code](https://code.claude.com/docs/en/mcp) e [Cursor](https://cursor.com/docs/context/mcp). Um cliente sem acesso às configurações, que aceite apenas OAuth ou que bloqueie chamadas HTTP autenticadas não conseguirá fazer a instalação por conta própria.

### Prazo e revogação

O link é privado, tem **uso único** e vence em **15 minutos**. Abrir as instruções não consome o acesso. A ativação troca o código por uma credencial individual. Guarde o link apenas enquanto necessário e evite compartilhá-lo em grupos, tickets, capturas de tela ou conversas públicas. Se o link se perder, expirar ou chegar à pessoa errada, revogue a conexão e gere outra.

Em **Conexões do site**, clique em **Atualizar** para consultar a situação. A ativação indica que a IA resgatou a credencial. Confira também o último uso e o resultado da consulta de teste. Para cancelar um convite ou acesso, clique em **Revogar acesso** e confirme. As demais IAs, o servidor do blog e as tarefas com o token MCP manual continuam funcionando.

Na conexão remota, `upload_image` recebe a imagem em base64. O envio por nome de arquivo usa o adaptador local. Depois da instalação, [envie uma pauta ao agente](#orientar-a-ia-pelo-painel) respeitando a permissão concedida.

## Orientar a IA pelo painel

1. Em **Gerenciar sites**, selecione o blog. Use uma [conexão já ativada](#conectar-minha-ia) ou o [adaptador MCP local](#conectar-o-codex-por-mcp).
2. Abra **Como orientar a IA pelo MCP** e clique em **Copiar instruções para a IA**. O texto inclui o site e o fluxo de trabalho, sem credenciais.
3. Cole as instruções na sessão do agente e acrescente a pauta, as fontes, as imagens autorizadas e até onde ele pode avançar. O painel copia o roteiro. A tarefa roda no cliente MCP.
4. Para testar a descoberta sem gravar, envie um pedido como este.

> No site pontok, leia get_site_config e get_editorial_guidelines. Obtenha o modelo pontok-v1 em get_post_template. Consulte get_available_blocks e get_block_schema para callout e table. Mostre uma seção com alerta e comparação dos horários de entrega. Não envie arquivos nem salve ou publique.

Consulte os [dez blocos e o exemplo de seção](editorial/contrato.md#blocos-dos-artigos). Os artigos completos exigem capa previamente enviada. Para uma proposta sem capa, teste o Radar. A prévia do MCP é textual e não grava. Depois de salvar um rascunho, use **Ver prévia** para a conferência visual no painel.

Para um agente sem experiência com o site, peça que leia `qualityRules` em `get_editorial_guidelines` ou `get_post_template` com o formato escolhido. Ali estão os [critérios de publicação](editorial/contrato.md#regras-de-qualidade) da API em uso. Aplique as regras à pauta e use `validate_post` para conferir o resultado. Se `canPublish` for falso, o MCP devolve `nextStep` e mostra em `quality.issues` o campo e a correção sugerida para cada pendência.

## Conectar o Codex por MCP

Para configurar com uma mensagem, use [Conectar minha IA](#conectar-minha-ia). As etapas a seguir são para a instalação manual por stdio. O adaptador MCP é um programa local que o Codex inicia para conversar com a API. Ele precisa estar instalado na máquina ou ambiente que executa a tarefa. Se você usa apenas o painel, esta etapa é opcional.

### 1. Preparar o adaptador

```sh
npm --prefix mcp ci
```

Configure o adaptador na máquina que executa o Codex. Use `mcp/.env` para testes locais ou `mcp/.env.production` para produção. Se o arquivo ainda não existir, copie [`mcp/.env.example`](../mcp/.env.example). O setup não cria um token de publicação.

Para uma tarefa do PontoK, preencha `FASTCONTEUDO_TOKEN` com o **Token MCP** desse site. Se precisar de um token, clique em **Emitir token MCP** em **Gerenciar sites**. O endereço a seguir é local. Em produção, use a URL HTTPS do serviço.

```dotenv
FASTCONTEUDO_URL=http://127.0.0.1:3410/
FASTCONTEUDO_SITE=pontok
FASTCONTEUDO_TOKEN=
```

Com `FASTCONTEUDO_SITE` definido, o adaptador preenche `site` quando omitido e recusa outro ID. O token MCP limita o acesso na própria API. Para operar vários blogs, registre um adaptador com nome e arquivo separados por site. Se omitir `FASTCONTEUDO_SITE`, informe `site` em cada chamada, inclusive no envio de imagens.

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

> No MCP fastconteudo-local, leia get_post_template com site pontok e formato pontok-radar-v1. Na instância de teste, consulte get_post e só prossiga se o slug teste-atendimento estiver ausente (HTTP 404). Adapte o modelo conforme qualityRules e a reportagem que forneci. Confira a autoria, a data e a URL original. Se faltar a fonte, avise. Execute validate_post, corrija cada erro de quality.issues seguindo path e fix e valide novamente. Com canPublish=true, confira preview_post. Salve o rascunho com save_editorial_post e expectedVersion igual a "new". Releia com get_post e mostre a nota e os avisos para revisão. Não publique.

Abra **PontoK** no painel e confira o cartão. Se o painel já estava aberto, alterne para outro canal e volte para atualizar a lista. Depois da revisão, publique pelo botão do cartão ou envie uma instrução explícita.

> Pelo MCP fastconteudo-local, confirme com get_post que pontok/teste-atendimento continua igual à versão aprovada. Publique somente essa nota com publish_post e o updatedAt conferido em expectedVersion. Confirme o estado published e o conteúdo com get_post.

Para corrigir uma publicação estruturada, guarde o `updatedAt` original, valide o documento completo e confira a prévia. Com autorização de publicação, use `publish_revision` com esse valor em `expectedVersion` e releia o resultado. Em HTTP 409, compare o registro atual com a versão lida antes de prosseguir. Não force a alteração com um timestamp mais recente.

Use `unpublish_post` com o mesmo canal e slug para retirar o texto. Em caso de falha de conexão, consulte o estado com `get_post` antes de repetir a gravação.

## Escolher o formato e enviar a capa

Os arquivos abaixo ilustram argumentos das ferramentas MCP. São modelos abreviados com dados e fontes fictícios. **URLs de exemplo bloqueiam a publicação**, inclusive em uma instalação local. Adapte o texto e os relacionados, substitua os links pelas fontes e destinos verificados e envie as imagens. Um site recém-cadastrado aceita todos os formatos da tabela. Para experimentar nele, ajuste `site` e use o token MCP correspondente.

| Exemplo | Ferramenta | O que ele demonstra |
| --- | --- | --- |
| [Post simples](exemplos/markdown.json) | `save_post` | Título, resumo, corpo Markdown, tags e capa opcional |
| [Artigo PontoK](exemplos/pontok.json) | `save_editorial_post` | Datas, seções, checklist, fontes, busca e relacionados |
| [Nota do Radar](exemplos/radar.json) | `save_editorial_post` | Veículo, autoria, link e aplicação prática. Pode ser enviada sem imagem |
| [Guia BiddingHand](exemplos/biddinghand.json) | `save_editorial_post` | Tabela, diálogo, mensagem, fonte e chamada para o produto |

O Radar permite experimentar um documento estruturado sem preparar uma imagem ou abrir arquivos do projeto.

> Use somente fastconteudo-local. Peça um modelo pontok-radar-v1 com get_post_template no site pontok. Teste o campo template com validate_post e preview_post. Mostre o texto, canPublish e a correção sugerida para o erro placeholder_url em quality.issues. Não grave nem publique.

### Imagens e legendas

Na conexão remota com permissão de edição, peça à IA para enviar o arquivo autorizado em base64 puro pelo campo `base64` de `upload_image`. A mídia fica pública a partir do envio. O passo a passo com nome de arquivo abaixo usa o adaptador local.

1. Separe um arquivo estático PNG, JPEG ou WebP de até 5 MiB e 25 megapixels. Para capa de artigo, use WebP em 3:2 no PontoK ou 16:9 na BiddingHand. Confira as [resoluções por formato](editorial/contrato.md#regras-de-qualidade). Use um nome simples como `capa.webp`, sem espaços ou subpastas. Coloque-o em `mcp/uploads/` na máquina do adaptador. Crie a pasta se necessário. Para usar outra pasta, defina o caminho absoluto em `FASTCONTEUDO_IMAGE_DIR`.
2. Chame `upload_image` com `{"site":"pontok","filename":"capa.webp"}` ou o ID do blog de destino. O retorno contém `url`, `width` e `height`. O campo `url` começa com `/media/`. Preserve esse caminho relativo ao salvar.
3. No Markdown, copie apenas o valor de `url` para `coverImage`. Nos dois exemplos de artigo estruturado, substitua `SUBSTITUA_PELA_URL_DO_UPLOAD` e as dimensões por **todos os três valores** do upload em `media.cover`.
4. Se a imagem for informativa, use `decorative: false` e escreva em `alt` uma descrição específica de pelo menos 8 caracteres. Para imagem apenas decorativa, use `decorative: true` e `alt: ""`. Preencha a legenda em `caption` e o crédito em `credit` quando disponíveis. Atualize ou remova `sourceName` conforme o arquivo. Para uma miniatura distinta, faça outro upload e preencha `media.thumbnail`.
5. Para um documento estruturado, use `validate_post` e `preview_post` antes de gravar. Depois de salvar o rascunho, releia-o e abra **Ver prévia** no painel para conferir os recortes, as fontes, as tabelas e a ordem das seções.

Se você já separou uma imagem de teste que pode ficar pública, experimente este pedido ao Codex. Para este exemplo, registre um segundo adaptador chamado `fastconteudo-biddinghand` com o ID `biddinghand` e o token MCP desse site.

> Use apenas fastconteudo-biddinghand. Obtenha o modelo biddinghand-v1 com get_post_template e confira a chave com get_post. Prossiga apenas se receber HTTP 404. Envie capa.webp com upload_image. Use a URL, a largura e a altura retornadas em media.cover. Adapte a descrição e os créditos à imagem. Valide com validate_post e confira preview_post. Salve o exemplo local com save_editorial_post e expectedVersion igual a "new". Releia com get_post e me mostre a capa, o texto alternativo, a legenda e o crédito. Mantenha o post como rascunho.

> [!IMPORTANT]
> A imagem fica pública no momento do envio, mesmo se o post for um rascunho. Retirar o texto do ar não revoga a URL do arquivo. Use apenas imagens próprias para divulgação.

### Usar os mesmos exemplos pela API

Ao enviar por HTTP, coloque `site` e `slug` na rota e remova esses dois campos **do nível superior** do JSON. Preserve `document.slug` nos formatos que o incluem. Se usar `expectedVersion`, passe o valor na consulta da URL e retire o campo do corpo. Envie o restante do objeto pelo servidor com `Authorization: Bearer <token MCP do site>` e `Content-Type: application/json`.

| Formato | Rota administrativa |
| --- | --- |
| Consultar o esquema e as regras de qualidade | `GET /admin/posts/{site}/schema/{format}` |
| Markdown | `PUT /admin/posts/{site}/{slug}` |
| Validar e obter a prévia | `POST /admin/posts/{site}/{slug}/validate` e `POST /admin/posts/{site}/{slug}/preview` |
| Corrigir uma publicação estruturada | `POST /admin/posts/{site}/{slug}/revision?expectedVersion={updatedAt}` |
| Artigo ou Radar | `PUT /admin/posts/{site}/{slug}/editorial` |
| Publicar após revisão | `POST /admin/posts/{site}/{slug}/publish` |
| Voltar a rascunho | `POST /admin/posts/{site}/{slug}/unpublish` |

Para atualizar um artigo, leia primeiro a versão integral e preserve o formato, os campos opcionais, a mídia e a ordem. O PUT substitui o documento inteiro. A [referência HTTP](api.md) descreve autenticação, limites e paginação. O [contrato editorial](editorial/contrato.md) detalha os campos por formato.

## Preparar a rotina diária

O agendamento fica no cliente que executa o Codex. Selecione a pasta de trabalho, o horário, o fuso e um ambiente com acesso ao MCP, à pasta de imagens e à rede. Faça uma execução manual no ambiente de teste antes de ativar a recorrência.

**Modelo de instrução para gerar rascunhos**

> Use apenas o MCP fastconteudo-local e o canal pontok. Consulte os posts recentes e escolha uma pauta inédita sobre organização da equipe. Registre as fontes verificadas. Se faltarem fontes ou a capa autorizada, ou houver conflito com um artigo existente, avise e encerre sem gravar. Use um slug estável, confira com get_post e só crie após um 404. Consulte get_site_config, get_editorial_guidelines e get_post_template para pontok-v1. Siga qualityRules. Envie a capa autorizada, execute validate_post e corrija os erros de quality.issues conforme path e fix. Repita a validação e confira preview_post. Se canPublish continuar falso, informe o que falta. Se estiver tudo certo, salve com save_editorial_post e expectedVersion igual a "new", confira o documento com get_post e informe o canal, o slug, as fontes e os avisos. Deixe a publicação para revisão manual. Não altere arquivos do site nem faça push.

Para publicação automática, indique expressamente o canal de destino, os critérios de qualidade e quando chamar `publish_post`. Confira o resultado na página do blog. Uma tarefa antiga que ainda escreve nos arquivos do blog precisa ser adaptada. Instalar o MCP não muda as instruções existentes.

## Integrar o blog real

1. [Cadastre o site](#cadastrar-um-site-e-gerenciar-chaves) e copie o `.env` do blog para o servidor dele. Use autenticação HTTP Basic na [listagem e no detalhe](api.md#consultar-posts-publicados). O Client ID equivale ao usuário e o Client Secret à senha nessa chamada. O servidor deve omitir o cabeçalho `Origin`.
2. Na página de listagem, consulte `GET /api/v1/posts?page=1&pageSize=20`. A API identifica o site automaticamente. O filtro opcional `site` precisa corresponder ao par. Percorra as páginas até `meta.total`. Para separar as notas do Radar, use `format=pontok-radar-v1`. Para listar apenas artigos nativos do PontoK, use `format=pontok-v1`.
3. Na página de um artigo, consulte `GET /api/v1/posts/{site}/{slug}` durante a requisição. Use `content` para Markdown e `editorial.document` com `editorial.media` no template de cada formato estruturado. O blog de demonstração mostra texto simples para facilitar o teste.
4. Preserve as URLs do seu site, inclusive o caminho das imagens. Para uma base com prefixo, use `new URL(caminho.slice(1), base)` para caminhos iniciados por `/media/`. A base deve terminar em barra. Sirva as imagens diretamente pela URL pública, sem enviar credenciais.
5. Gere título, descrição, URL canônica, imagem de compartilhamento e sitemap a partir das publicações atuais. Se o site hoje só consulta os dados durante o build, a leitura dinâmica precisa de uma adaptação inicial.
6. Teste a página inicial, a lista, o artigo e a retirada do ar. Confira no celular e no computador. Defina como o site responde quando a API falhar e por quanto tempo um cache pode atrasar as mudanças.

Ao migrar um acervo existente, faça backup, mantenha os slugs e valide uma amostra de cada formato antes da troca. Compare texto, créditos, links, datas, capas e ordem. A instalação começa vazia e não importa os repositórios dos blogs automaticamente.

## Diagnóstico rápido

| Sintoma | O que fazer |
| --- | --- |
| Painel mostra **Serviço indisponível** | Confira `/health`, a porta e a URL base. No desenvolvimento use o painel em `localhost:3411` com a API na porta 3410. |
| HTTP 401 | Confira a instalação de destino. No painel, entre novamente com o usuário e a senha. No blog, confira o Client ID e o Client Secret. No MCP, confira o token de publicação. Após uma troca, reinicie os processos afetados. |
| HTTP 403 ou erro de origem | As chamadas de leitura Basic e do MCP devem partir do servidor e omitir o cabeçalho `Origin`. |
| HTTP 400 ao salvar | Verifique o canal, o slug e os campos. Em artigos estruturados confira as dimensões da imagem e se o slug da rota corresponde ao documento. |
| HTTP 404 no detalhe do blog | Consulte `get_post` no mesmo canal. Confirme o slug e se o estado é `published`. |
| HTTP 409 | Confira o ID de site, o formato do slug e a versão original. Releia com `get_post`. `publish_revision` exige uma publicação estruturada e o `updatedAt` correspondente. |
| `canPublish: false` ou HTTP 422 | [Revise cada erro de qualidade](editorial/contrato.md#corrigir-uma-proposta-pelo-mcp). A validação e a prévia não gravam. Um rascunho pode ser salvo com pendências. HTTP 422 indica que a operação foi recusada e a versão anterior foi preservada. |
| HTTP 429 | Aguarde a janela de um minuto e reduza a frequência das chamadas administrativas. O limite é 120 chamadas administrativas por minuto por IP, com uma cota de 10 falhas de login no mesmo período. |
| O blog exibe uma versão antiga | Verifique o detalhe público, o cache do site e se a consulta ainda ocorre somente no build. |
| A capa aparece no painel e falha no site | Confirme a base pública e o prefixo de `/media/`. Se o navegador buscar os arquivos de outro domínio por JavaScript ou canvas, confira `CORS_ORIGINS`. |
| Os posts somem após reiniciar | Confira qual `DATA_DIR` ou volume o processo montou. Preserve o volume original antes de fazer qualquer restauração. |

Para manter o serviço, use uma única API por volume e faça cópias consistentes de `sites.json`, `posts.json` e `media/`. O [guia de operação](dokploy.md#backup-e-reversão) descreve como proteger e testar a restauração.

[Voltar ao README](../README.md) · [API](api.md) · [Formatos editoriais](editorial/contrato.md) · [Deploy](dokploy.md)
