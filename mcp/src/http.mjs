import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createServer } from './tools.mjs';

// O Nest já autenticou esta requisição. Nunca use Host ou a URL do cliente
// para encaminhar o token às rotas da API.
export async function handleMcpHttp(
  req,
  res,
  body,
  { site, token, access, port },
) {
  if (!site || !token || !Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Configuração da conexão MCP inválida.');
  const server = createServer({
    target: new URL('http://127.0.0.1:' + port + '/'),
    token,
    fixedSite: site,
    access,
  });
  // Cada requisição tem seu próprio transporte, credencial e conjunto de ferramentas.
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } finally {
    await server.close();
  }
}
