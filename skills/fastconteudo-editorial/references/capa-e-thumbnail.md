# Capa e thumbnail

Crie uma arte por artigo novo e derive dela dois arquivos. Uma thumb avulsa pode partir de uma imagem já fornecida. Se a miniatura precisar de outra composição para continuar legível, faça uma variação coerente. Não gere material novo quando o pedido for só avaliar, planejar ou revisar texto.

## 1. Planejar o enquadramento

Leia o contrato e observe, quando disponíveis, a página do artigo e o cartão na listagem. Veja o recorte no celular e se o tema já sobrepõe texto. Inspecione capas autorizadas do mesmo blog para identificar paleta, composição e linguagem visual. Não copie uma arte publicada. Na ausência de referência, escolha uma cena concreta da matéria com foco claro, bom contraste e espaço nas bordas.

| Destino | Capa sugerida | Miniatura sugerida |
| --- | --- | --- |
| Sem especificação | 1280 × 720 | 640 × 360 |
| PontoK em `pontok-v1` | 1200 × 800 | 600 × 400 |
| BiddingHand em `biddinghand-v1` | 832 × 468 | 416 × 234 |

As medidas do tema e as regras atuais do destino prevalecem. Verifique se o quadro comporta os dois recortes. Reserve o centro para o elemento que identifica o assunto. Prefira imagem sem título embutido, marcas ou letras pequenas, salvo padrão explícito e autorizado.

## 2. Gerar a imagem de verdade

Use a ferramenta nativa de geração de imagens disponível no cliente, como `image_gen` no Codex. Solicite uma imagem original em resolução suficiente para a maior saída, com a proporção pretendida. Descreva o objeto, a ação, o detalhe essencial, enquadramento, estilo, luz e o que evitar. Siga as instruções da ferramenta. Para editar arte fornecida, visualize o original e use a ferramenta de edição de imagens com essa referência.

Exemplo para um artigo sobre organizar um caderno antes de costurar

> Fotografia editorial horizontal 16:9, câmera acima de uma bancada de madeira clara. No centro, duas folhas de papel creme dobradas e encaixadas uma na outra, com o vinco bem visível. Um carretel de linha azul ao lado indica a próxima etapa. Luz lateral suave, textura do papel em foco e margem livre para recorte. Sem pessoas, texto, logotipos ou marcas d’água.

Uma ilustração gerada não é registro documental de um evento. Não simule evidências, prints de produto ou depoimentos. Respeite licenças, privacidade e consentimento. Para gráficos factuais, confirme os dados e a representação antes de usá-los.

Guarde o original disponível em uma pasta de saída privada. Use o arquivo ou anexo que a ferramenta de fato retornou. Se a ferramenta não existir ou não disponibilizar os pixels, tente uma arte adequada já autorizada pelo usuário. Caso falte a arte, entregue o texto e o pedido de imagem pronto para uso, marque capa e thumb como pendentes e não publique. Não acione provedores pagos adicionais por conta própria.

## 3. Exportar sem perder o original

Use [preparar-imagens.mjs](../scripts/preparar-imagens.mjs) para exportar um raster estático já aprovado. O utilitário precisa de Node.js e `sharp`. Ele procura a dependência na skill, no runtime do Codex e no projeto atual ou em `backend`. Execute em diretório confiável. Para indicar a instalação, acrescente `--sharp-dir` com o diretório que contém `node_modules`. Se necessário, use um conversor local equivalente disponível ou uma instalação autorizada de `sharp` em pasta de ferramentas separada do blog.

Substitua os caminhos e tamanhos, resolvendo o script a partir da pasta desta skill. Exemplo de uma chamada

```sh
node "/caminho/fastconteudo-editorial/scripts/preparar-imagens.mjs" --entrada "/saidas/caderno/original.png" --saida "/saidas/caderno" --slug ordem-das-paginas --capa 1280x720 --thumb 640x360 --foco center
```

O script exporta `ordem-das-paginas.webp` e `ordem-das-paginas-thumb.webp`. Leia no JSON `cover` e `thumbnail`, cada um com `path`, `filename`, `width`, `height`, `bytes` e `sha256`. Evite sobrescrever saídas anteriores. Se a imagem for pequena, gere outra maior ou use medidas permitidas pelo contrato. Nunca estique nem declare dimensões falsas. Se o tema exigir outro formato, respeite-o usando um conversor compatível.

## 4. Inspecionar e identificar

Abra os dois arquivos. Confira nitidez, artefatos, precisão, contraste e foco. Observe a thumb também reduzida a cerca de 160 px de largura. O assunto ainda é reconhecível? Se o foco se perdeu no recorte, experimente `--foco north`, `south`, `east` ou `west` em outra pasta. Se a arte estiver errada, ajuste a geração. Não chame uma imagem de revisada se não a viu.

Escreva o alt de cada variante com base no que ficou visível. Por exemplo, “Folhas dobradas e encaixadas ao lado de um carretel azul”. Use alt vazio só para decoração. Uma legenda útil poderia dizer “Teste a sequência das páginas antes de costurar o miolo”. Informe crédito verdadeiro e indique ilustração gerada por IA quando aplicável. Separe alt, legenda, crédito e nome de arquivo. Confira as duas saídas e os vínculos de mídia usados pelo destino. Uma miniatura entregue não garante que o tema a exiba.
