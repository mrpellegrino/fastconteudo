# 002 — Cadastro e acesso por site

O operador cria e edita sites no painel sem alterar o código. O identificador
permanece o mesmo quando o nome ou as origens mudam, preservando a chave
`site + slug`. Os identificadores históricos mantêm seus formatos nativos.

O cliente de leitura envia a API Key no servidor do blog. O MCP pode usar o
Secret do site para tarefas editoriais. O operador usa o `ADMIN_TOKEN` já
configurado para administrar a instância. A API rejeita a troca de função ou
de site. As URLs de mídia continuam públicas, inclusive para rascunhos.

Cada credencial individual tem 32 bytes aleatórios e um prefixo de função.
O painel permite copiar o valor só na emissão. O servidor persiste o hash SHA-256
e compara em tempo constante. Os arquivos de ambiente dos consumidores ficam
fora do Git. O serviço nunca recebe a credencial pela URL. A lista de origens
limita as leituras com `Origin`. Chamadas entre servidores continuam autenticadas
mesmo quando omitem esse cabeçalho. O Secret só é aceito sem `Origin`.

O cadastro usa o mesmo volume e o mesmo escritor da [decisão 001](001-persistencia.md).
As chaves podem ser revogadas e renovadas individualmente ou em conjunto.
O serviço só passa a reconhecer os novos hashes após gravar o arquivo com sucesso.
Não há exclusão de sites nem troca de ID nesta versão.

Veja a [migração](../../backend/migrations/003-sites.md) e o [contrato HTTP](../api.md).
