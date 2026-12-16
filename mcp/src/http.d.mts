import type { IncomingMessage, ServerResponse } from 'node:http';

export function handleMcpHttp(
  req: IncomingMessage,
  res: ServerResponse,
  body: unknown,
  options: {
    site: string;
    token: string;
    access: 'read' | 'write';
    port: number;
  },
): Promise<void>;
