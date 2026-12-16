# 003 — Sites e credenciais

Antes da atualização, faça uma cópia consistente do volume. Use uma réplica
e mantenha o diretório de dados anterior. A migração é automática.

- O banco `posts.json` aceita v1, v2 e v3. A abertura grava v3 sem transformar os
  documentos nem tocar nos originais em `media/`. O servidor v2 rejeita o marcador
  v3, evitando reabrir os posts sem chave durante um retorno à versão antiga.
- Se ausente, `sites.json` nasce em v1 com os cadastros `pontok` e `biddinghand`.
  Cada entrada contém ID, nome, origens e hashes separados de leitura e edição.
  Um hash nulo indica que a credencial está inativa. A aplicação rejeita um
  cadastro inválido, duplicado ou que deixe posts sem site.
- Com o `ADMIN_TOKEN` já configurado, [emita as credenciais pelo painel](../../docs/como-usar.md#cadastrar-um-site-e-gerenciar-chaves).
  Use a API Key no servidor do blog e o Secret no ambiente do MCP. Uma consulta
  de posts sem chave deve retornar HTTP 401, inclusive para os sites preexistentes.

Restaure os arquivos do mesmo backup. Voltar à versão anterior exige a cópia
anterior do volume. Restrinja o acesso no proxy antes de servir uma versão que
permita leitura anônima. Consulte o [guia de operação](../../docs/dokploy.md#backup-e-reversão).
