# Fastconteudo

O projeto nasceu para publicar nos blogs PontoK e BiddingHand sem gravar
os posts no código dos sites. Cada pessoa pode hospedar a própria instância,
com chaves, volume e rotinas editoriais independentes.

O Codex envia imagens e o documento editorial completo via MCP, salva o rascunho e
publica quando autorizado pela tarefa. Os sites consultam a API pública durante a
requisição. O painel permite revisar, publicar e retirar posts. Os documentos
estruturados são editados via MCP. O painel também edita textos simples em Markdown.

Sucesso: publicar um post sem modificar nem reconstruir o código dos sites.
Compromissos: leitura pública apenas de publicados, separação por site, slugs estáveis,
dados e imagens persistidos fora do código e preservados em reinícios.

Cada instância atende um operador, com dois canais, API, painel e adaptador MCP.
O servidor não agenda tarefas nem migra blogs automaticamente. Quem hospeda
define domínio, retenção de backups e automações. Reavaliar a persistência
quando o volume ou a concorrência exigirem vários processos de escrita.
