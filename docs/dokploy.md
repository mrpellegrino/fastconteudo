# FastConteúdo no Dokploy

Crie um fork de [mrpellegrino/fastconteudo](https://github.com/mrpellegrino/fastconteudo)
para controlar as versões que chegam ao seu servidor. A aplicação serve o painel e a
API na mesma origem. O MCP roda no computador do assistente. Os sites, textos e imagens
ficam em um volume persistente do seu servidor.

## Configuração da aplicação

No Dokploy, conecte o provedor GitHub ao seu fork.
Se a instalação do GitHub estiver limitada a repositórios selecionados, inclua o fork.
Crie uma **Application** e confira as opções antes do primeiro deploy.

| Campo | Valor |
|---|---|
| Repositório e branch | `SEU_USUARIO/fastconteudo` · `main` |
| Build Path | `/` (raiz do repositório) |
| Build Type | Dockerfile |
| Dockerfile Path | `Dockerfile` |
| Docker Context Path | `.` (raiz, com backend e frontend) |
| Build Stage | Deixar vazio para usar a etapa final |
| Porta interna do domínio | `3410` com HTTPS no proxy |
| Verificação de saúde | `GET /health` recebe HTTP 200 e `{"status":"ok"}` |
| Mount do tipo Volume | `fastconteudo-data` em `/data`, gravável pelo usuário `node` |
| Réplicas e atualização | 1, ordem `stop-first` na atualização e na reversão |

Use um domínio próprio como `https://conteudo.exemplo.com/` ou hospede a aplicação
sob `https://www.exemplo.com/fastconteudo/`. Para a segunda opção, configure o caminho externo
`/fastconteudo` na porta 3410, preservando o prefixo (Strip Path desligado).
As rotas da aplicação têm essa base pública, inclusive `/fastconteudo/health`
e `/fastconteudo/media/...`. O healthcheck interno do Docker usa `/health`.
As demais URLs do domínio continuam vinculadas ao serviço do site.

Use o mesmo nó do volume em um cluster. O lowdb mantém os documentos em memória e
serializa gravações dentro de um processo. A instância anterior deve encerrar antes
da próxima iniciar. Essa escolha implica um intervalo curto de indisponibilidade nas
trocas de versão. O `compose.yaml` é uma opção local com porta ligada ao loopback.

## Variáveis de execução

- `ADMIN_TOKEN` é obrigatório. Gere uma chave aleatória exclusiva de produção com
  pelo menos 32 caracteres. A imagem aceita um arquivo `/data/.env` privado
  (permissão 0600 do usuário node). Se a variável também estiver definida
  no ambiente da aplicação, ela tem precedência. Mantenha a chave fora
  do Git, dos argumentos de build, dos blogs e de qualquer variável `VITE_*`.
- `CORS_ORIGINS` recebe as origens HTTPS permitidas para o painel e a mídia, separadas
  por vírgula sem espaços, sem barra final. Inclua os blogs que usam imagens em canvas
  no navegador. O painel usa a própria origem. Leituras de posts com `Origin` usam
  as origens permitidas no cadastro do site. Prefira buscar posts no servidor do blog.
- O Dockerfile define `PORT=3410`, `HOST=0.0.0.0`, `DATA_DIR=/data` e
  `FRONTEND_DIR=/app/frontend`. Mantenha esses valores. O diretório persistente
  guarda `sites.json`, `posts.json` e `media/`. Guarde a API Key no servidor do blog e o
  Secret na máquina do adaptador MCP, cada um em seu próprio ambiente de execução.

## Conferência e atualização

> [!IMPORTANT]
> A atualização encerra a leitura anônima de posts. Planeje a troca dos clientes antes
> de promover a versão. Preserve o volume, teste uma cópia em ambiente isolado e valide
> a leitura autenticada. Os sites `pontok` e `biddinghand` começam sem chaves. Depois
> da atualização, emita as chaves de produção no painel e configure os blogs. Uma
> integração antiga sem API Key receberá HTTP 401 até ser atualizada.

**Antes do primeiro deploy sobre uma instalação existente**, guarde um
[backup do volume](#backup-e-reversão) e o identificador do commit em execução.
Na primeira inicialização, a aplicação migra automaticamente `posts.json` de v1
ou v2 para **v3**. O cadastro fica separado em `sites.json` v1. A aplicação
anterior recusa o arquivo de posts v3. Planeje a janela de manutenção com o tempo
necessário para restaurar os dados se houver uma reversão.

1. Com o volume e a chave configurados, faça o primeiro deploy e confira o commit
   no painel do Dokploy. Verifique a saúde e a tela de entrada na URL HTTPS.
2. Entre no painel com `ADMIN_TOKEN`. Abra [Gerenciar sites](como-usar.md#cadastrar-um-site-e-gerenciar-chaves),
   emita as credenciais uma única vez e guarde-as em um gerenciador de segredos.
   Consulte `/api/v1/posts?site=pontok&format=pontok-v1` com
   `Authorization: Bearer <API Key do PontoK>`. Uma instalação nova retorna a lista vazia.
   Sem chave, tanto essa consulta quanto `/admin/posts?site=pontok` devem retornar 401.
3. Em ambiente de ensaio, crie um rascunho e confira que não aparece na consulta do blog.
   Reinicie, entre no painel e confira texto e mídia. Arquivos de mídia são públicos,
   mesmo antes de publicar o texto.
4. Confira o **Auto Deploy** para a branch `main`. O [provedor GitHub do Dokploy](https://docs.dokploy.com/docs/core/auto-deploy)
   permite disparar o deploy em pushes para a branch configurada. O projeto usa essa
   integração direta. Para revisar as mudanças antes do deploy, trabalhe em outra branch.
5. Configure a URL base HTTPS, o ID e o Secret do site no [adaptador MCP](como-usar.md#conectar-o-codex-por-mcp).
   Os sites devem buscar os posts em tempo de execução. Os envios pelo MCP não fazem push.
6. Abra o [blog de demonstração local](como-usar.md#rodar-o-blog-de-demonstração)
   com a URL do servidor e a API Key do site para conferir os publicados antes de conectar o site real.

## Backup e reversão

Pare o único escritor e faça uma cópia consistente de **todo** o volume, incluindo
`sites.json`, `posts.json` e `media/`. Criptografe o backup, pois ele pode incluir
a chave em `/data/.env`. Guarde a revisão da aplicação correspondente e valide a
restauração em um volume separado. Confira os cadastros, os acessos, os textos
e os hashes das capas. Restaurar `sites.json` antigo também restaura o estado das
credenciais daquele momento. Renove as chaves afetadas antes de reabrir o acesso.

**Para voltar à v2**, consulte as [migrações](../backend/migrations) e siga estes passos.

1. Bloqueie a leitura externa de `/api/v1/posts` e suas subrotas no proxy, incluindo
   o prefixo `/fastconteudo/` se houver. A aplicação antiga admite leituras anônimas.
2. Pare a API e preserve o volume v3, inclusive as gravações posteriores à migração.
   Restaure o backup v2 em um volume separado e use o commit daquela mesma versão.
   Trocar somente a imagem Docker deixa o serviço indisponível com o arquivo v3.
3. Confira os posts e a mídia na rede interna. Mantenha a restrição no proxy
   enquanto a aplicação antiga estiver em uso. Para recuperar a leitura com API Key,
   volte a uma versão compatível com v3 e valide as credenciais antes de reabrir o acesso.
