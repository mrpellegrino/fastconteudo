# FastConteúdo no Dokploy

Crie um fork de [mrpellegrino/fastconteudo](https://github.com/mrpellegrino/fastconteudo)
para controlar as versões que chegam ao seu servidor. A aplicação serve o painel e a
API na mesma origem. O contêiner inclui o MCP remoto. O adaptador stdio continua disponível no computador do assistente. Os sites, textos e imagens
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
| Docker Context Path | `.` (raiz, com backend, frontend e mcp) |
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

Defina o login do painel nas variáveis de execução **do FastConteúdo**.

```dotenv
ADMIN_USERNAME=operador
ADMIN_PASSWORD=
```

Escolha um usuário de até 128 caracteres e preencha a senha com 12 a 1024
caracteres. Use um gerenciador de senhas para gerar e guardar uma senha exclusiva.
A imagem aceita um arquivo `/data/.env` privado (permissão 0600 do usuário
`node`). Variáveis configuradas no ambiente da aplicação têm precedência.
Mantenha o login fora do Git, dos argumentos de build, do MCP e dos blogs.

- Se a API só recebe conexões pelo Traefik, com um único salto confiável,
  defina `TRUST_PROXY_HOPS=1` para limitar tentativas de login por IP do cliente.
  Sem essa variável, a API usa o endereço da conexão direta. Nesse caso o limite
  pode ser compartilhado atrás de um proxy. Mantenha a porta interna fechada ao público.
- `CORS_ORIGINS` recebe as origens HTTPS permitidas para o painel e a mídia, separadas
  por vírgula sem espaços e sem barra final. Inclua os blogs que usam imagens em
  canvas no navegador. A leitura de posts com Client Secret exige chamadas entre
  servidores sem o cabeçalho `Origin`.
- O Dockerfile define `PORT=3410`, `HOST=0.0.0.0`, `DATA_DIR=/data` e
  `FRONTEND_DIR=/app/frontend`. Mantenha esses valores. O diretório persistente
  guarda `sites.json`, `posts.json`, [`mcp-connections.json`](../backend/migrations/005-mcp-connections.md) quando presente e `media/`.

## Atualizar uma instalação existente

Antes de trocar a imagem, preserve o [backup do volume](#backup-e-reversão),
o identificador do commit em execução e a configuração privada dos consumidores.
Teste a nova versão com uma cópia isolada do volume.

1. Configure o usuário e a senha acima para a nova versão. O login anterior
   com `ADMIN_TOKEN` deixa de funcionar. Se algum adaptador MCP usava essa
   chave global, configure-o com o token MCP individual do site.
2. Atualize a aplicação. A primeira inicialização migra `sites.json` para v2.
   Se necessário, também atualiza `posts.json` para v3. Os tokens de publicação
   individuais e as API Keys anteriores continuam ativos inicialmente.
3. Para migrar um blog em funcionamento, siga a
   [troca de credenciais por site](../backend/migrations/004-clients.md).
   Emita o primeiro par pela API, configure a aplicação do blog e confira a
   leitura antes de revogar a API Key antiga. A renovação do par pelo painel
   invalida a chave antiga imediatamente.

## Conferir o deploy

1. Com o volume e o login configurados, faça o primeiro deploy e confira o commit
   no painel do Dokploy. Verifique a saúde e a tela de entrada na URL HTTPS.
2. Entre no painel com o usuário e a senha. Abra [Gerenciar sites](como-usar.md#cadastrar-um-site-e-gerenciar-chaves).
   Na primeira instalação, emita o par do site e clique em **Copiar .env do site**.
   Salve as três variáveis no ambiente do servidor do blog correspondente.
   Consulte `/api/v1/posts` com [HTTP Basic](api.md#consultar-posts-publicados).
   Uma instalação nova retorna a lista vazia. Sem credenciais, tanto essa
   consulta quanto `/admin/posts?site=pontok` devem retornar 401.
3. Em ambiente de ensaio, crie um rascunho e confira que não aparece na consulta do blog.
   Reinicie, entre no painel e confira texto e mídia. Arquivos de mídia são públicos,
   mesmo antes de publicar o texto.
4. Confira o **Auto Deploy** para a branch `main`. O [provedor GitHub do Dokploy](https://docs.dokploy.com/docs/core/auto-deploy)
   permite disparar o deploy em pushes para a branch configurada. O projeto usa essa
   integração direta. Para revisar as mudanças antes do deploy, trabalhe em outra branch.
5. Use [Conectar minha IA](como-usar.md#conectar-minha-ia) para o acesso remoto. O proxy precisa encaminhar o prefixo e o cabeçalho de autorização das rotas `/mcp`, incluindo `/mcp/agent/`. Para o modo local, configure a URL base HTTPS, o ID editorial e o token MCP do site no [adaptador MCP](como-usar.md#conectar-o-codex-por-mcp).
   Os sites devem buscar os posts em tempo de execução. Os envios pelo MCP não fazem push.
6. Abra o [blog de demonstração local](como-usar.md#rodar-o-blog-de-demonstração)
   com a URL do servidor e o par do site para conferir os publicados antes de conectar o site real.

## Backup e reversão

Pare o único escritor e faça uma cópia consistente de **todo** o volume, incluindo
`sites.json`, `posts.json` e `media/`. Criptografe o backup, pois ele pode incluir
o login em `/data/.env`. Guarde a revisão da aplicação correspondente e valide a
restauração em um volume separado. Confira os cadastros, os acessos, os textos
e os hashes das capas. Restaurar `sites.json` antigo também restaura o estado das
credenciais daquele momento. O mesmo vale para as conexões de IA restauradas. Renove as chaves afetadas antes de reabrir o acesso.

Para voltar à versão anterior, pare a API e preserve as gravações posteriores à
migração. Restaure um backup em volume separado, o commit e as configurações
compatíveis dele e dos blogs. A versão anterior do serviço recusa `sites.json`
v2. Uma simples troca da imagem pode impedir a inicialização.

Confira os cadastros, os posts, a mídia e a autenticação na rede interna. Se a
versão restaurada admitir leitura anônima de posts, bloqueie o acesso externo
a `/api/v1/posts` e suas subrotas no proxy, incluindo o prefixo
`/fastconteudo/` se houver. Mantenha a restrição até voltar a uma versão com
leitura autenticada. Consulte as [migrações](../backend/migrations).
