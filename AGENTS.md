# Fastconteudo

Leia VISION.md, GOVERNANCE.md, docs/fundacao.md e docs/tarefa.md.
Localize o plugin **Fábrica LDR** no catálogo de skills do ambiente e abra
`iniciar-projeto/SKILL.md`. As referências portáteis ficam em
`iniciar-projeto/references/resultado/` do plugin; não dependa do cache de uma máquina.
As nove regras permanentes e a regra frontend-react-standards estão selecionadas,
com exceções documentadas em docs/decisions/001-persistencia.md.
As duas regras manuais de envelope e erros não estão ativadas.

NestJS e TypeScript estrito em backend; React/TypeScript estrito em frontend;
MCP remoto por Streamable HTTP e local por stdio em mcp. Ações de domínio em casos de uso; consultas em repositórios.
Uma única instância escreve no banco. Nunca execute duas APIs no mesmo DATA_DIR.
Não versionar .env, dados, imagens dos posts, credenciais ou artefatos de build.
Os diagramas da documentação em docs/ fazem parte do repositório.

Comandos e preparação: README.md. Verificações: npm run build e npm run lint em
backend e frontend; npm run test:integration em backend; npm test em mcp
(após build do backend). Revisão independente obrigatória para mudanças de comportamento.
No repositório original mrpellegrino/fastconteudo, a branch main aciona o deploy
do Dokploy. Cada fork precisa de sua própria configuração em docs/dokploy.md.
Consulte docs/editorial/contrato.md e docs/editorial/analise.md para os formatos nativos.
