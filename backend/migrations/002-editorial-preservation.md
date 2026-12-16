# 002 — Documento editorial preservado

Na abertura, PostsRepository migra a versão 1 para a versão 2 por gravação atômica.
Mantém posts, dados e datas anteriores. Post.editorial é opcional. A versão antiga
recusa o arquivo v2, evitando perder dados ao voltar para um editor antigo.
Para reverter, restaure a cópia v1 do volume junto com a versão anterior da API.
Os formatos pontok-v1, pontok-radar-v1 e biddinghand-v1 têm documento
original validado sem transformação, mais mídia com dimensões, alt e legenda/crédito
opcionais. Datas editoriais não são substituídas por timestamps do serviço.
Campos desconhecidos geram erro, nunca descarte silencioso. Post nativo não pode ser
sobrescrito pelo PUT simples ou por outro formato. O Radar pode vir sem mídia.
Listas preservam metadados de exibição. O detalhe inclui a íntegra do documento.
sourceOrder guarda a ordem relativa do site para o desempate de datas.
