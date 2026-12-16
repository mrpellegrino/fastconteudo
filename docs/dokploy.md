# FastConteúdo no Dokploy

Crie um fork de [mrpellegrino/fastconteudo](https://github.com/mrpellegrino/fastconteudo)
para controlar as versões que chegam ao seu servidor. A aplicação serve o painel e a
API na mesma origem. O MCP roda no computador do assistente. Os textos e as imagens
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
- `CORS_ORIGINS` recebe as origens HTTPS permitidas, separadas por vírgula sem espaços,
  sem barra final. Inclua os blogs que buscam a API ou usam as imagens em canvas no navegador.
  O painel usa a própria origem.
- O Dockerfile define `PORT=3410`, `HOST=0.0.0.0`, `DATA_DIR=/data` e
  `FRONTEND_DIR=/app/frontend`. Mantenha esses valores. O diretório persistente
  guarda `posts.json` e `media/`.

## Conferência e atualização

1. Com o volume e a chave configurados, faça o primeiro deploy e confira o commit
   no painel do Dokploy. Verifique a saúde e a tela de entrada na URL HTTPS.
2. Consulte `/api/v1/posts?site=pontok&format=pontok-v1`. Um serviço novo deve
   responder com lista vazia. Sem chave, `/admin/posts?site=pontok` deve retornar 401.
3. Em ambiente de ensaio, crie um rascunho e confira que não aparece na API pública.
   Reinicie, entre no painel e confira texto e mídia. Arquivos de mídia são públicos,
   mesmo antes de publicar o texto.
4. Confira o **Auto Deploy** para a branch `main`. O [provedor GitHub do Dokploy](https://docs.dokploy.com/docs/core/auto-deploy)
   permite disparar o deploy em pushes para a branch configurada. O projeto usa essa
   integração direta. Para revisar as mudanças antes do deploy, trabalhe em outra branch.
5. Configure a URL base HTTPS e o segredo no [adaptador MCP](como-usar.md#conectar-o-codex-por-mcp).
   Os sites devem buscar os posts em tempo de execução. Os envios pelo MCP não fazem push.
6. Abra o [blog de demonstração local](como-usar.md#rodar-o-blog-de-demonstração)
   com a URL do servidor para conferir os publicados antes de conectar o site real.

## Backup e reversão

Pare o único escritor e faça uma cópia consistente de **todo** o volume.
Criptografe o backup, pois ele pode incluir a chave em `/data/.env`. Guarde a
revisão da aplicação correspondente. Valide a restauração em um volume separado
e confira textos e hashes das capas. Antes de reverter entre versões de esquema,
consulte as [migrações](../backend/migrations). O banco v2 exige uma aplicação
compatível. Para voltar à v1, restaure em conjunto a cópia v1 e o aplicativo antigo.
Não remova o volume durante a atualização.
