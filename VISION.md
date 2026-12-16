# Fastconteudo

O projeto nasceu para publicar nos blogs PontoK e BiddingHand sem gravar
os posts no código dos sites. Cada pessoa pode hospedar a própria instância,
com chaves, volume e rotinas editoriais independentes.

A IA opera o CMS pelo MCP. A pessoa responsável cadastra sites, define a pauta,
as fontes e as permissões de publicação. O painel oferece instruções para
a IA, gestão de credenciais, prévia dos documentos e edição simples em Markdown.

Sem consultar o código dos blogs, o agente descobre os formatos e exemplos de
blocos. Ele consulta o acervo, prepara imagens e texto, valida o artigo e revisa
uma prévia textual antes de gravar. Uma correção autorizada de um documento
estruturado publicado pode entrar no ar sem passar por rascunho. A aplicação
confere a versão lida para evitar sobrescrever uma edição posterior.
O servidor de cada blog usa seu Client ID e Client Secret para consultar os posts
publicados durante a requisição.

Sucesso: publicar um post sem modificar nem reconstruir o código dos sites.
Compromissos: leitura autenticada apenas de publicados, separação por site, slugs estáveis,
dados e imagens persistidos fora do código e preservados em reinícios.

Cada instância atende um operador com vários sites, API, painel e adaptador MCP.
O operador pode conectar a IA por uma instrução privada de uso único, com acesso por site, prazo e revogação individual. O token MCP manual permanece disponível para automações locais. O operador
entra com usuário e senha para administrar os cadastros e as credenciais. As imagens têm endereços públicos.
O servidor não agenda tarefas nem migra blogs automaticamente. Quem hospeda
define domínio, retenção de backups e automações. Reavaliar a persistência
quando o volume ou a concorrência exigirem vários processos de escrita.
