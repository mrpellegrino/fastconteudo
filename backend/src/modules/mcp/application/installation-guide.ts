import type { Connection } from './connection';

// O link só identifica o convite. Nenhuma credencial faz parte deste Markdown.
export function installationGuide(c: Connection, prefixed: boolean) {
  const endpoint = prefixed ? '/fastconteudo/mcp' : '/mcp';
  const key =
    'fastconteudo_' + c.site.replaceAll('-', '_') + '_' + c.id.slice(0, 8);
  const access =
    c.access === 'write'
      ? 'Edição e publicação com autorização do usuário'
      : 'Somente leitura, incluindo rascunhos, validação e prévia';
  return `# Conectar o FastConteúdo ao seu cliente MCP

Configure apenas o aplicativo em que recebeu a mensagem. O site é ${c.site}.
${access}. A conexão vence em ${c.expiresAt}.
Use Streamable HTTP com Authorization Bearer.

## Antes de ativar

1. Verifique se pode configurar um servidor MCP remoto no perfil pessoal do cliente e guardar o segredo de modo privado. Se o cliente não permitir, informe a limitação antes de ativar. Preserve as conexões existentes. Se o nome ${key} já estiver em uso, escolha um nome livre.
2. Leia o link original completo na mensagem do usuário. Use HTTPS, exceto em localhost. A parte depois de # é o código privado de instalação. Não a envie na consulta GET. Se essa parte faltar, solicite a mensagem completa pelo canal privado. Nunca peça a senha do painel nem as chaves do blog.
3. Use somente a origem exata da mensagem e preserve o prefixo do caminho (inclusive /fastconteudo/ quando presente). Não siga redirecionamentos nem envie segredos a serviços de busca, proxies de leitura ou endereços de terceiros.

## Ativar uma única vez até ${c.setupExpiresAt}

Use estes caminhos completos. Substitua apenas o caminho do link recebido e descarte o fragmento ao montar as URLs. Conserve o protocolo, o domínio e a porta originais. O prefixo, quando houver, já está incluído.

    ATIVACAO=${endpoint}/agent/${c.id}/activate
    MCP=${endpoint}

Em JavaScript, use new URL(caminho, linkOriginal) para cada valor acima. Não concatene segmentos extras. A URL MCP é o valor de <URL_MCP> nas configurações abaixo.

Faça um POST sem corpo à URL de ativação com o cabeçalho Authorization: Bearer <código após #>. Capture a resposta JSON em memória, sem imprimi-la. A resposta contém token, site, access e expiresAt. Confira site="${c.site}" e access="${c.access}". Use o campo token como credencial do servidor MCP, nunca o código do link. O convite só permite um resgate. Um erro após o resgate pode exigir que o operador revogue a conexão e gere outra.

## Registrar no aplicativo atual

Use o cofre do cliente ou o arquivo pessoal protegido do usuário. Mantenha os demais servidores. Não grave credenciais no repositório, em logs, no histórico de comandos ou na resposta da conversa. Substitua <URL_MCP> e <TOKEN> em memória.

### Codex local

No config.toml do CODEX_HOME (por padrão ~/.codex/config.toml) mescle uma entrada como esta, sem combinar o cabeçalho com OAuth.

    [mcp_servers.${key}]
    url = "<URL_MCP>"
    http_headers = { Authorization = "Bearer <TOKEN>" }

### Claude Code

Use a configuração MCP no escopo do usuário com nome ${key}, tipo http, URL <URL_MCP> e headers.Authorization igual a Bearer <TOKEN>. Confira as opções disponíveis em claude mcp add --help. Proteja o segredo ao registrar a conexão.

### Cursor e clientes com mcpServers

Mescle a entrada no arquivo pessoal de servidores MCP, como ~/.cursor/mcp.json no Cursor.

    {"mcpServers":{"${key}":{"url":"<URL_MCP>","headers":{"Authorization":"Bearer <TOKEN>"}}}}

Outros clientes compatíveis devem usar a mesma URL, o transporte Streamable HTTP e o cabeçalho acima. Não instale código remoto, plugins ou adaptadores adicionais.

## Confirmar a conexão sem alterar conteúdo

Recarregue a configuração quando possível. Use initialize, notifications/initialized e tools/list pelo cliente MCP. Chame get_site_config com site="${c.site}" e confirme que corresponde ao destino. Consulte get_editorial_guidelines para o formato indicado. Não envie imagens, não grave rascunhos nem publique durante o teste. Informe apenas o nome da conexão, site, permissão e resultado. Se o aplicativo exigir aprovação ou reinício, indique essa etapa e não declare a conexão testada antes da consulta real.
`;
}
