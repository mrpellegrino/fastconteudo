# 003 — Sites e credenciais

Este registro descreve a criação de `sites.json` v1. A [migração 004](004-clients.md)
atualiza o cadastro para v2 e descreve a configuração de acesso vigente.

Antes da atualização, faça uma cópia consistente do volume. Use uma réplica
e mantenha o diretório de dados anterior. A migração é automática.

- O banco `posts.json` aceita v1, v2 e v3. A abertura grava v3 sem transformar os
  documentos nem tocar nos originais em `media/`. O servidor v2 rejeita o marcador
  v3, evitando reabrir os posts sem chave durante um retorno à versão antiga.
- Se ausente, `sites.json` nasce em v1 com os cadastros `pontok` e `biddinghand`.
  Cada entrada contém ID, nome, origens e hashes separados de leitura e edição.
  Um hash nulo indica que a credencial está inativa. A aplicação rejeita um
  cadastro inválido, duplicado ou que deixe posts sem site.
- Na versão 1 do cadastro, o operador usava uma chave administrativa global.
  O servidor do blog usava uma API Key e o MCP recebia uma credencial
  individual de publicação. Uma consulta de posts sem chave retorna HTTP 401.

Restaure os arquivos do mesmo backup. Voltar à versão anterior exige a cópia
anterior do volume. Restrinja o acesso no proxy antes de servir uma versão que
permita leitura anônima. Consulte o [guia de operação](../../docs/dokploy.md#backup-e-reversão).
