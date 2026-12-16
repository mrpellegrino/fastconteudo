# Fundação — contrato v5

O projeto usa Nest CLI 11, React com TypeScript, Vite, Node 24 e npm com
lockfiles separados. O backend NestJS organiza as funcionalidades nos módulos
`auth`, `posts`, `sites` e `media`, além de `mcp`. Em produção, serve o painel compilado e a API
no mesmo contêiner. O cliente usa Streamable HTTP no endpoint do FastConteúdo ou mantém o adaptador local via stdio. Os dois transportes compartilham as ferramentas e consultam a mesma API.

## Regras da Fábrica LDR 0.3.0

Aplicam-se senior-software-engineer-mode, clean-code-typescript,
backend-architecture, backend-module-rule, domain-driven-modules,
authorization-rbac-abac, backend-security, database-orm-provider,
database-standards e frontend-react-standards. A [decisão de persistência](decisions/001-persistencia.md)
registra as exceções. As regras manuais api-response-standard e
enterprise-error-handling seguem desativadas. As listas paginadas usam
`{data,meta}` e os erros seguem o padrão HTTP do Nest.

## Acesso e conteúdo

O operador configura usuário e senha no ambiente da API e inicia uma sessão no
painel. Ele administra os sites em `/admin/sites`. A autorização central aplica
as políticas de cada módulo. O servidor de cada blog usa o Client ID e o Client
Secret para consultar os publicados. O token MCP de cada site dá acesso
editorial independente. Veja a [decisão sobre credenciais](decisions/002-acesso-por-site.md)
e a [referência da API](api.md).

A conexão remota possui uma credencial por instalação, com site, escopo e vencimento. A API guarda os hashes em mcp-connections.json v1 e valida a permissão em cada chamada. Somente leitura inclui nove ferramentas. Com edição e publicação, o agente usa as [15 ferramentas MCP](../README.md#as-15-ferramentas-do-cms).
A API gera o JSON Schema pelo mesmo esquema Zod aplicado à gravação.
O adaptador combina esse contrato com instruções e exemplos de dez tipos de
bloco. O painel orienta o operador e mostra a prévia de documentos salvos.
O MCP oferece prévia textual e validação de propostas sem gravá-las.

O par site e slug identifica cada documento. PUT substitui o conteúdo e
salva um rascunho. POST publish/unpublish altera a visibilidade. POST revision
substitui um documento estruturado publicado, preservando a data inicial da
publicação e o estado. A comparação de `expectedVersion` dentro da fila de
gravação rejeita conflitos com HTTP 409. A versão é obrigatória para a
revisão direta e opcional nas operações editoriais anteriores.

O [contrato editorial](editorial/contrato.md) descreve Markdown e os três
formatos nativos. A API aceita imagens PNG, JPEG ou WebP de até 5 MiB.

O lowdb usa `posts.json` v3, `sites.json` v2 e o diretório `media` no mesmo
volume persistente. Uma única instância grava os dados. Falhas de escrita
devolvem erro e restauram o estado em memória. Consulte as
[migrações](../backend/migrations) e o [guia de hospedagem](dokploy.md).

## Critérios de aceite

A revisão independente segue as mesmas regras da implementação. Confira build,
lint, login e encerramento da sessão, autorização e isolamento por site,
renovação independente dos acessos, migração, rascunho e publicação, paginação,
validação, escrita concorrente e reinício. Confirme que uma IA consegue descobrir
blocos pelo MCP, detectar uma tabela inválida, revisar uma prévia sem gravar, publicar e
corrigir sem derrubar a página. Verifique também a recusa de versões desatualizadas. Exercite o MCP pelo SDK oficial e o
painel com a API ativa. O [registro da tarefa](tarefa.md) reúne as evidências.
