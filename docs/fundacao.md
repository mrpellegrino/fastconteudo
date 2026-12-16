# Fundação — contrato v2

Base: geradores oficiais Nest CLI 11 e create-vite React TypeScript, Node 24.14,
npm e lockfiles separados. As opções --no-observe/--skip-skills não existem no CLI
obtido; scaffold gerado sem integrações extras.

Componentes: backend NestJS por domínio posts, sites e media; frontend por feature content e sites;
mcp adaptador stdio que fala com a API HTTP. Backend também serve o painel compilado
em produção, num único container. Codex executa o adaptador localmente.

Regras ativas da Fábrica LDR 0.3.0: senior-software-engineer-mode,
clean-code-typescript, backend-architecture, backend-module-rule,
domain-driven-modules, authorization-rbac-abac, backend-security,
database-orm-provider, database-standards e frontend-react-standards.
Exceções: docs/decisions/001-persistencia.md. Manuais api-response-standard e
enterprise-error-handling não ativadas; HTTP de erro padrão Nest, listas `{data,meta}`.

O README e docs/editorial/contrato.md descrevem HTTP, MCP, os três formatos
editoriais e o formato Markdown. Admin exige Bearer,
site e slug compõem a identidade. PUT idempotente substitui conteúdo e salva rascunho;
POST publish/unpublish altera visibilidade explicitamente. O operador gerencia os sites
em `/admin/sites`. A autorização central usa as políticas de cada módulo. Cada site
tem uma API Key de leitura de publicados e um Secret de edição. O ADMIN_TOKEN global
continua no painel. Veja a [decisão sobre credenciais](decisions/002-acesso-por-site.md).
Sem exclusão nesta fundação. Imagens PNG/JPEG/WebP verificadas por assinatura, até 5 MB.

O lowdb usa posts.json v3, sites.json v1 e diretório media. Consulte as
[migrações](../backend/migrations).
Instância única, volume persistente obrigatório. Falhas de escrita devolvem erro e
restauram estado em memória. Dados existentes não são sobrescritos na inicialização.

Aceite: builds, lint, teste HTTP de autorização, rascunho/publicação, isolamento por site,
paginação, validação, escrita concorrente e reinício; teste MCP com SDK oficial;
painel consumindo endpoint de saúde e fluxo editorial. Evidências em docs/tarefa.md.
Revisor separado recebe esta seleção e aponta bloqueios de entrega.

Hospedagem no Dokploy da VPS LDR conforme docs/dokploy.md.
Ainda falta integrar o consumo nos blogs (SSR/cache e SEO).
Nesta etapa nenhum blog existente ou tarefa agendada é alterado.
