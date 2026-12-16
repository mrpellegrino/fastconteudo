# 001 — Banco documental inicial

Versão 1: `{ schemaVersion: 1, posts: Post[] }` em `DATA_DIR/posts.json`.
Criação idempotente em PostsRepository.onModuleInit; banco existente é lido e preservado.
Versão desconhecida impede inicialização. Alterações futuras exigem migração explícita,
backup e teste de restauração. Não há Prisma: exceção em docs/decisions/001-persistencia.md.
