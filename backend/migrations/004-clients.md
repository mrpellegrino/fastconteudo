# 004 — Login do painel e par de leitura por site

## Antes da atualização

Guarde uma [cópia consistente do volume](../../docs/dokploy.md#backup-e-reversão),
o commit em uso e a configuração privada dos serviços. Configure
`ADMIN_USERNAME` e `ADMIN_PASSWORD` no FastConteúdo. Remova o antigo
`ADMIN_TOKEN` da configuração ativa. Se um adaptador MCP usava essa credencial
global, substitua-a pelo token MCP do site antes de retomar a automação.

## Alteração dos dados

Na inicialização, o repositório de sites valida `sites.json` e converte a
versão 1 para a versão 2. Cada cadastro preserva ID, nome, origens e hashes
das credenciais anteriores. Os novos campos `clientId` e `clientSecretHash`
começam nulos e só são preenchidos juntos. A API rejeita IDs de cliente
duplicados ou pares incompletos no arquivo. A migração preserva os documentos
em `posts.json` e os originais em `media/`.

Instalações novas usam a versão 2 desde a primeira inicialização. Para um
site sem integração anterior, use [Gerenciar sites](../../docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves)
e copie o `.env` diretamente pelo painel.

## Migrar um blog que usa API Key

O procedimento abaixo mantém o acesso antigo ativo até a conferência da nova
integração. Repita para cada site. Em todas as chamadas administrativas após o
login, envie o token de sessão como Bearer. Use HTTPS e mantenha os segredos
fora dos registros do cliente HTTP.

1. [Inicie uma sessão](../../docs/api.md#sessão-do-painel). Consulte
   `GET /admin/sites` e localize o identificador editorial do blog.
2. Se `clientId` estiver nulo, envie `POST /admin/sites/{site}/client`
   com `{}`. Guarde `clientId` e `clientSecret` da resposta. Se já existir um
   par, essa chamada retorna HTTP 409. Use os valores guardados nesse caso.
3. Configure no servidor do blog `FASTCONTEUDO_URL`, `FASTCONTEUDO_CLIENT_ID`
   e `FASTCONTEUDO_CLIENT_SECRET`. Use [HTTP Basic](../../docs/api.md#consultar-posts-publicados)
   na consulta de publicações. Remova `FASTCONTEUDO_API_KEY` do novo consumidor.
4. Valide a lista, um artigo e as imagens no blog. Confira se o par consulta
   apenas os posts publicados do site correto.
5. Envie `POST /admin/sites/{site}/revoke` com `{"key":"apiKey"}`.
   Confirme que a chave anterior recebe HTTP 401 e que a leitura com Basic
   continua funcionando. Encerre a sessão com `POST /admin/logout`.

O hash da API Key antiga continua válido até revogação ou troca do acesso de
leitura. Usar `rotate` ou `revoke` com `client` ou `both` invalida essa chave
imediatamente, inclusive ao emitir o par pelo painel. A opção `secret` afeta
somente o token MCP. A API não emite novas API Keys.

## Reversão

O código que espera `sites.json` v1 rejeita a versão 2. Para restaurar a versão
anterior, recupere o volume, o código e as configurações correspondentes ao
mesmo backup. Verifique se a restauração reativou credenciais já revogadas.
