# 001 — Persistência leve para uso pessoal

Data: 16/12/2026. Base: pedido explícito de banco não relacional o mais leve possível
e armazenamento de imagens leve, semelhante ao SeaweedFS.

Escolha técnica: lowdb 7, banco documental JSON embarcado, sem ORM ou servidor de banco.
Arquivo gravado atomicamente e mutações serializadas no processo. Imagens em filesystem
persistente, nomeadas por SHA-256, com acesso HTTP. Adaptador MediaStorage permite
substituição futura. Nenhum SeaweedFS/S3 está ativo nesta versão.

Exceção às regras database-orm-provider e database-standards da Fábrica LDR:
Prisma é omitido para atender a prioridade explícita do dono de banco documental leve.
MongoDB com Prisma exigiria infraestrutura adicional. Evolução do schema permanece
versionada em backend/migrations. Não há geração de client nem migração Prisma a validar.

Autenticação: chave de serviço Bearer em variável de ambiente, mínimo 32 caracteres,
comparação em tempo constante, no lugar de login JWT/sessão. Exceção local à regra
backend-security, adequada ao único operador e ao cliente MCP sem usuário interativo.
Painel mantém chave somente em memória. Não há senhas de usuário armazenadas.
A leitura pública prevista na primeira versão foi substituída pela
[autorização por site](002-acesso-por-site.md). Saúde e mídia seguem públicas.
Rotacionar chave trocando ADMIN_TOKEN e reiniciando; usar HTTPS na implantação.

Limites: banco inteiro em memória e reescrito a cada alteração; único processo escritor;
sem histórico de revisões. Salvar um publicado o torna rascunho e remove-o da API até
republicação. Imagens têm URLs públicas inclusive para rascunhos; não enviar imagens privadas.
Reavaliar quando houver vários escritores ou banco grande. Fazer backup do volume inteiro.
