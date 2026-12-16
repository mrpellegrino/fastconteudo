# Fundação local — 16/12/2026

Responsável: Codex, a pedido de Dayvson. Contrato: docs/fundacao.md v1.
Escopo entregue: backend, frontend, banco documental, mídia, adaptador MCP,
Dockerfile/compose, configuração local e documentação de consumo.

## Evidências

- Geradores oficiais: Nest CLI 11 e create-vite React TS; Node 24.14/npm 11.9.
- Backend: build e ESLint; integração HTTP com autorização, validação, isolamento
  por site, rascunho invisível, publicação/retirada, paginação, 8 gravações concorrentes,
  reinício com banco e mídia preservados, rejeição de SVG e correção de arquivo truncado.
- Frontend: build e oxlint; teste Chrome headless com API e Vite reais,
  saúde recebida, entrada, criar rascunho, publicar, retirar, sair e ausência de
  overflow horizontal em 1280/390/320px. Nenhum pageerror capturado.
- MCP: SDK oficial Client + StdioClientTransport; seis ferramentas listadas,
  save/get/list/publish/unpublish e upload válido/inválido passaram.
- Banco: criação v1 e releitura após reinício verificadas. Prisma omitido conforme
  decisão 001, portanto sem client ou migração Prisma.
- npm audit: sem vulnerabilidades nas dependências de produção do backend;
  frontend e MCP sem vulnerabilidades na instalação. Zod atualizado para 4.6.7
  após alerta; ferramentas de desenvolvimento do backend ainda reportam 19 moderadas.
- Segredos e banco local ignorados pelo Git, conferidos com git check-ignore.

Revisão independente: agente separado ldr_revisao, somente leitura, mesma seleção
de regras do contrato. Dois achados corrigidos: CORP das imagens entre domínios
e gravação atômica de mídia. Teste HTTP cobre ambos. Parecer registrado em docs/revisao.md.

## Segunda etapa em 16/12/2026

O pedido foi ampliado para preservar o acervo, publicar o repositório e
instalar o serviço no Dokploy. Consulte o [guia](dokploy.md).

- Gravação, publicação em ordem inversa e releitura após reinício preservaram
  92 artigos, 8 notas do Radar, ordem de exibição e bytes das 92 capas.
- A prévia em Chrome com painel compilado servido pelo Nest conferiu 100 registros,
  2.882 trechos, 392 subtítulos e 92 imagens a 320 px. A jornada de criação,
  publicação e retirada também passou a 1280, 390 e 320 px.
- A integração HTTP passou com migração v1 para v2. As sete ferramentas MCP
  foram verificadas com o SDK, incluindo envio por nome de arquivo e base64.
- O Docker Desktop estava parado. A validação local usou Node e
  `docker compose --env-file backend/.env config --quiet`.

Configuração local preparada por scripts/setup.mjs sem expor a chave. Não há posts
reais importados. Os testes limpam seus diretórios temporários.

## Cadastro de sites e chaves individuais em 16/12/2026

O mantenedor solicitou gestão pelo painel, atualização do GitHub e implantação da
versão em sua VPS. Base `219d0a1`, [contrato v2](fundacao.md), nove regras
permanentes e frontend da Fábrica LDR, com as mesmas exceções do projeto.

- Administração de sites com emissão, rotação e revogação conjunta ou por função.
  O painel não salva chaves no armazenamento do navegador.
- Migração de posts v1 e v2 para v3. Inicialização testada com cadastro incompleto
  e inválido, com interrupção antes de servir os dados.
- HTTP entre três sites com rascunhos, publicados, origens permitidas, credenciais
  cruzadas, alterações simultâneas e reinício. MCP com Secret e site fixo ou variável.
- Chrome em desenvolvimento e em produção local. A cópia das chaves foi conferida
  em uma área de transferência simulada. A prévia a 320 px conferiu 100 documentos,
  2.882 trechos, 392 intertítulos e 92 capas. Dados e imagens reais ficaram fora do Git.

A validação dos blogs usa cópias de ensaio. Conectar os sites e alterar as tarefas
agendadas continuam fora desta entrega.

## Acesso do painel e dos blogs em 16/12/2026

O login usa `ADMIN_USERNAME` e `ADMIN_PASSWORD`. Cada blog consulta seus
posts por HTTP Basic com o par gerado pelo FastConteúdo. O token de publicação
do MCP continua independente. Veja [API](api.md) e [migração](../backend/migrations/004-clients.md).

Build, lint, integração HTTP e MCP passaram. O ensaio Chrome cobriu cadastro,
cópia das três variáveis, publicação, revogação, login e saída. O teste de
migração manteve o acesso legado até o corte e conferiu o isolamento entre
sites. A configuração Compose passou pela validação com o ambiente local.
