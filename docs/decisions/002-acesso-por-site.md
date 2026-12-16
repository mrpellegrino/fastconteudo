# 002 — Cadastro e acesso por site

O operador cria e edita sites no painel sem alterar o código. O identificador
editorial permanece o mesmo quando o nome ou o acesso mudam, preservando o par
`site` e `slug`. Os sites históricos mantêm seus formatos nativos.

## Acesso por função

- O operador define `ADMIN_USERNAME` e `ADMIN_PASSWORD` no ambiente do
  FastConteúdo. A API confere a senha com bcrypt e emite uma sessão temporária.
  Tanto o painel quanto a API mantêm a sessão em memória. Sair, reiniciar a API
  ou completar oito horas invalida o acesso.
- Cada servidor de blog recebe URL, Client ID e Client Secret. O FastConteúdo
  associa o par ao cadastro, identifica o site na listagem e exige que o ID
  editorial na consulta de detalhe coincida. HTTP Basic exige uma conexão HTTPS
  fora do ambiente local. Somente os posts publicados ficam visíveis.
- O adaptador MCP usa o token de publicação do site como Bearer. Esse token
  permite enviar mídia, ler e editar rascunhos, publicar e retirar posts. A
  automação pode continuar quando o operador renova o par do blog.

A API recusa chamadas Basic ou com token MCP que tragam o cabeçalho `Origin`.
O blog consulta a API no servidor e entrega o HTML ao navegador. Os endereços de
mídia continuam públicos, inclusive para rascunhos.

## Persistência e renovação

O Client ID usa 16 bytes aleatórios. O Client Secret e o token MCP usam 32 bytes
aleatórios cada. Os prefixos distinguem as funções. A API só devolve os segredos
na emissão. O cadastro persiste o identificador e os hashes SHA-256 dos segredos,
comparados em tempo constante. A configuração privada de cada serviço fica fora
do Git.

O cadastro usa o volume e o escritor da [decisão 001](001-persistencia.md).
A troca de credenciais entra em vigor depois de gravar o arquivo. A primeira
versão do cadastro usava uma API Key para leitura. Instalações atualizadas
podem emitir o primeiro par em paralelo à chave anterior pela API e revogá-la
quando o blog estiver pronto. Veja a [migração](../../backend/migrations/004-clients.md)
e o [contrato HTTP](../api.md).
