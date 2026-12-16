# Fastconteudo

Uso exclusivo de Dayvson. Hoje as tarefas diárias do Codex gravam artigos nos fontes
dos blogs Pontok e BiddingHand, exigindo deploy para disponibilizar novos posts
(brief de 16/12/2026).

O Codex envia imagens e o documento editorial completo via MCP, salva o rascunho e
publica quando autorizado pela tarefa. Os sites consultam a API pública durante a
requisição. O painel permite revisar, publicar e retirar posts. Os documentos
estruturados são editados via MCP. O painel também edita textos simples em Markdown.

Sucesso: publicar um post sem modificar nem reconstruir o código dos sites.
Compromissos: leitura pública apenas de publicados, separação por site, slugs estáveis,
dados e imagens persistidos fora do código e preservados em reinícios.

Escopo inicial: serviço pessoal em uma instância, dois sites, API, painel e adaptador MCP.
Não inclui multiusuário, cobrança, agendamento no servidor ou migração automática dos blogs.
O destino é o Dokploy na VPS LDR. Domínio próprio, retenção de backups e atualização
das tarefas ficam a definir. Reavaliar o banco quando volume ou concorrência
exigirem várias instâncias.
