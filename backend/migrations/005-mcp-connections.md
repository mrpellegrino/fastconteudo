# 005 — Conexões de IA por site

O servidor cria `mcp-connections.json` em `DATA_DIR` na primeira geração de um convite pelo operador. A ausência desse arquivo equivale a uma instalação sem conexões de IA. Não é preciso converter `sites.json`, posts, mídias ou credenciais manuais.

A versão 1 do arquivo contém `schemaVersion` e `connections`. Cada entrada registra ID, site, nome, permissão, datas e os hashes SHA-256 dos códigos aleatórios. O servidor substitui o hash do convite pelo da credencial na ativação e remove ambos na revogação. O estado é calculado a cada acesso. O arquivo é escrito de forma atômica pelo único processo da API. Um registro inválido ou com ID duplicado interrompe a inicialização.

Inclua o arquivo no [backup do volume](../../docs/dokploy.md#backup-e-reversão). Uma versão anterior ignora as conexões e deixa de oferecer o acesso remoto. Preserve o arquivo na reversão. Ao restaurar backups antigos, examine e revogue conexões que possam voltar a ser válidas antes de reabrir o serviço.
