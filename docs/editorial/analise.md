# Como preservar a qualidade dos dois blogs

O PontoK responde a uma dúvida de RH, o Radar comenta uma publicação externa e a BiddingHand ensina a tomar uma decisão comercial. Ao publicar pelo MCP, preservar o roteiro de cada formato e manter separados linha fina (`summary`), abertura, subtítulos e chamada para o produto.

## O que foi analisado

Análise de 16/12/2026 dos campos de **92 artigos e 8 notas**, das 92 capas e dos modelos de página em `main` do PontoK (`00db1e0`) e da BiddingHand (`5056590`). Inclui inspeção visual das capas, sem reapuração de notícias, parecer jurídico ou comparação com produção.

| Medida | PontoK | BiddingHand |
| --- | --- | --- |
| Artigos | 32 guias e 13 notícias | 24 de vendas, 9 de atendimento e 14 de IA na operação |
| Título em caracteres, mínimo / mediana / máximo | 39 / 54 / 71 | 38 / 50 / 65 |
| Linha fina em caracteres | 95 / 136 / 164 | 107 / 128 / 172 |
| Palavras para o tempo de leitura | 318 / 360 / 699 | 753 / 774 / 920 |
| Tempo de leitura | 2 a 4 minutos | 4 a 5 minutos |
| Subtítulos autorais / parágrafos de seção | 109 / 219 | 283 / 512 |

Os temas estimam 200 palavras por minuto. A BiddingHand inclui subtítulos, tabelas e falas nessa conta. Usar as faixas como referência, sem truncar originais. Dentro de cada blog, nenhum título, linha fina, abertura, subtítulo, parágrafo de seção ou solução se repetiu integralmente, mesmo ignorando caixa, acentos e pontuação.

## PontoK

**A pergunta conduz o texto.** Terminam em pergunta 42 dos 45 títulos e todos os 109 subtítulos. Em “São Mateus (ES) libera lojas até 20h. E a saída da equipe?”, a linha fina delimita datas e empregados abrangidos. A abertura distingue o horário da loja do fim do turno. O exemplo reserva 20 minutos para conferir o caixa. A lista divide as tarefas entre lojista, contabilidade e gestor.

- Conservar os 45 exemplos, os 137 itens de conferência e as correções datadas, como a de 13 de dezembro em `fim-escala-6x1`. O tema acrescenta os títulos dos blocos de exemplo, conferência, produto e fontes.
- Manter separados os 173 links de referência e as quatro reportagens que motivaram análises. Preservar rótulos e trechos como `#page=7`. A equipe assina por padrão. Só atribuir revisão jurídica quando houver crédito confirmado.
- Guardar esfera e local independentemente. Há matérias federais sobre Betim e Belo Horizonte. Distinguir a data de referência da publicação (`published` em 30 artigos, senão `date`) e da revisão (`reviewed`).
- Preservar `seo.query`, intenção, recurso indicado e ordem dos relacionados. As 45 perguntas de busca diferem dos títulos. Os 131 vínculos internos encontram destino no acervo.

### Radar de RH

As oito notas de quatro veículos trazem autoria, data e URL, sem capa ou slug de artigo. Identificar quem falou nas quatro citações. Separar “Na prática com o PontoK” do relato. Os resumos têm 210 a 304 caracteres. Em “Quem faz hora extra quase todo dia relata mais desgaste”, cortar em 160 caracteres eliminaria a ressalva final de que a comparação não prova causalidade.

## BiddingHand

**A cena conduz à decisão.** Há 27 títulos iniciados por “Como” e 12 terminados em pergunta. Apenas 13 dos 283 subtítulos são perguntas. Em “Até onde dar desconto sem perder a margem?”, o cliente pede 10% em cem aventais. A tabela compara três cenários. A conversa revela que 90 peças bastam para a abertura. A mensagem seguinte combina o prazo de resposta. Preservar essa sequência permite ao leitor repetir o raciocínio.

- Todos os artigos estão na faixa editorial de 750 a 950 palavras. Há 46 com seis seções e um com sete. Preservar 40 tabelas com cabeçalhos, 42 conversas com 149 falas identificadas, 33 mensagens e 14 listas com 52 itens.
- O tema monta sumário, âncoras, legendas “Exemplo de conversa” e “Exemplo de mensagem” e os dois títulos finais. O autor fornece obstáculo, solução e objetivo. Cada `help.goal` completa “quero” na mensagem de diagnóstico. Em quatro artigos `help.memory` leva à página de memória com IA. Nos outros 43, o segundo botão abre a calculadora.
- Há 45 links junto à seção pertinente em 41 artigos. Seis antigos não têm fonte estruturada e aparecem em `withoutSectionOrArticleSource` no relatório. Preservar os originais e conferir referências ao revisar. Para novos artigos, manter a exigência editorial de fonte verificada.

## Capas, miniaturas e legendas

Os 92 WebP têm hashes distintos. Os sites recortam a capa para as miniaturas e usam `alt=""` nas imagens decorativas. Nenhuma capa tem legenda visível cadastrada. A BiddingHand usa o título em `og:image:alt`. Guardar arquivo original, dimensões, nome, texto alternativo, legenda e crédito em campos próprios quando fornecidos.

| Blog | Originais | Direção visual |
| --- | --- | --- |
| PontoK | 30 de 756×504 e 15 de 1200×800 | Recortes fotográficos em preto e branco sobre cores vivas. Objetos situam a rotina, como o relógio no turno noturno e a fachada natalina em São Mateus. O mascote K em 3D é uma variação. Usar `cover` para localizar o arquivo. Nenhum nome coincide com o slug. |
| BiddingHand | 38 de 832×468, 8 de 832×466 e 1 de 1440×810 | Azul-marinho, laranja e marfim, com recortes monocromáticos. A tesoura sobre a etiqueta traduz a negociação. Concentrar a ação no centro, sem gravar a manchete na arte. O site localiza o WebP pelo slug. |

## Como verificar a integração dos sites

1. Salvar via MCP e comparar o documento lido pela API com o original, incluindo ordem dos blocos, acentos, créditos, datas e links. Comparar SHA-256 das capas. Rascunhos ficam fora das páginas públicas.
2. Conferir os destaques. No PontoK, `fim-escala-6x1` abre o carrossel, seguido pelas duas matérias de 16/12 ordenadas por `position`. Na BiddingHand, 46 artigos têm a mesma data. Preservar a ordem de `blogPosts` e a distinção entre `topic` e `category` para filtros e relacionados.
3. No celular e no computador, comparar cartão, carrossel e artigo, incluindo recorte, sumário, tabela, legendas e destinos dos botões. Conferir URL canônica, dados estruturados e prévia de compartilhamento. Exportar um story da BiddingHand em 1080×1920. Para capa remota, verificar CORS e o carregamento anônimo antes de desenhar no canvas.

## Reprodução local

Executar na raiz do Fastconteudo com Node 24 e dependências do backend instaladas. Usar cópias confiáveis das revisões indicadas, pois os scripts importam `blog-posts.mjs`.

```sh
node scripts/perfil-editorial.mjs "<raiz do PontoK>" "<raiz de BIDDINGHAND/site>" --artigos
node scripts/audit-editorial.mjs "<raiz do PontoK>" "<raiz de BIDDINGHAND/site>" "<caminho do módulo sharp>"
```

O primeiro gera métricas por slug e totais. O segundo gera `docs/editorial/inventario.json` e, com Sharp, as pranchas `pontok-capas.png` e `biddinghand-capas.png` na mesma pasta. Esses arquivos ficam fora do Git. Os modelos consultados são `frontend/src/blog/catalog.ts` e `render.tsx` no PontoK, e `pages.mjs` e `assets/story.js` na BiddingHand.
