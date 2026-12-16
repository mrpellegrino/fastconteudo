# Revisão independente — fundação local

Data: 16/12/2026. Revisor: execução separada ldr_revisao, somente leitura.
Candidato: árvore Git `13d3947a817b2657bc4130afd6ae3036459f71e4`, sem commit.
Contrato e regras: docs/fundacao.md v1, com exceções da decisão 001.

Parecer: **favorável à fundação local; nenhum achado bloqueante permanece**.
Conferidos autorização, validação, isolamento por site, persistência, contratos,
frontend, MCP, configuração e documentação. Dois achados corrigidos e conferidos:

1. Imagens entre domínios: CORP cross-origin em /media.
2. Integridade: temporário com flush, rename atômico e recuperação em reenvio.

Evidências recebidas da coordenação, compatíveis com os testes inspecionados:
build/lint de ambas as aplicações; integração HTTP com concorrência e reinício;
MCP com SDK oficial, incluindo mídia válida/inválida; jornada Chrome sem pageerror
ou overflow em 1280/390/320px. Revisor conferiu diff staged limpo e ausência de
segredos/dados no índice. Não executou novamente os testes.

Não medido: Docker, implantação, consumo pelos blogs, memória em produção,
restauração de backup. Alertas dev do backend registrados em docs/tarefa.md.
O parecer cobre a entrega local; publicação não está autorizada por este registro.
## Revisão editorial e de preparação da implantação

Em 16/12/2026, o revisor independente ldr_revisao emitiu parecer favorável após
conferir a migração v2, proteção contra sobrescrita entre formatos, ordenação,
integridade de imagens e prévias. O complemento conferiu upload por nome de arquivo,
esquema Bearer, preparação local, exclusões do Docker e teste de mesma origem.
Sem bloqueios remanescentes. As execuções foram feitas pela coordenação e
registradas em [tarefa.md](tarefa.md). A revisão do Dockerfile foi estática.

Na VPS LDR, o primeiro build Docker (`3746802`) iniciou com uma réplica saudável e
o volume `fastconteudo-data` montado em `/data`. O revisor conferiu as alterações
para o prefixo HTTPS e o carregamento do ambiente do volume. A integração HTTP, o
cliente MCP e o teste de produção no Chrome passaram também com `/fastconteudo/`.
O teste verificou que painel, chamadas autenticadas e imagens ficam sob esse caminho.

## Acesso por Client ID e Client Secret em 16/12/2026

Revisão independente do diff sobre `0f18869` com a seleção de regras de
[fundação](fundacao.md). Sem bloqueios para a migração por etapas. O parecer
complementar aprovou os ajustes de recuperação do rascunho na mesma aba após
expiração da sessão e o suporte opcional a um salto de proxy confiável.

## CMS para agentes em 16/12/2026

Revisão independente do FastConteúdo sobre `789f4df` e das integrações
dos dois blogs, com a seleção de regras de [fundação](fundacao.md).
O parecer final aprovou a verificação de versão dentro da fila de escrita,
a rejeição de slugs reservados no PontoK e a validação de links alinhada
aos consumidores. A orientação de revisão explica como preservar as datas
editoriais que determinam a ordem das publicações.

## Qualidade antes da publicação em 16/12/2026

Revisão independente sobre a base `cf7235f` com parecer favorável após
dois ajustes. A verificação de preenchimento bloqueia sequências de
símbolos e repetições excessivas de frases. A proporção da imagem usa as
dimensões de exibição conforme a orientação EXIF e preserva os bytes
originais. Os testes de regressão estão em
[quality.mjs](../backend/test/quality.mjs).

## Conexão de IA por instrução em 16/12/2026

Revisão independente sobre a base `bd85859`. As regras de acesso das
consultas passaram para a política central, a verificação de Origin
ficou no middleware do MCP e cada ação de gestão recebeu seu caso de uso.
O [registro de persistência](../backend/migrations/005-mcp-connections.md)
descreve os cuidados de backup e reversão.

O ensaio de revisão confirmou o limite do convite, um resgate em dez
tentativas simultâneas, recusa de troca de site, reversão de uma falha
simulada de escrita e revogação. O [teste de transporte](../mcp/test/http.mjs)
exercita o cliente real do SDK com os caminhos fornecidos ao agente.
