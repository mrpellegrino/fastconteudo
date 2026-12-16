import { InstallationGuideUseCase } from '../../application/use-cases/installation-guide.usecase';
import {
  Body,
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
  Header,
  HttpCode,
  Headers,
  MethodNotAllowedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public, CurrentMcp } from '../../../../common/authorization';
import type { McpPrincipal } from '../../authorization/connection-access';
import { ActivateConnectionUseCase } from '../../application/use-cases/activate-connection.usecase';

@Controller('mcp')
export class McpController {
  constructor(
    private readonly setup: ActivateConnectionUseCase,
    private readonly instructions: InstallationGuideUseCase,
  ) {}

  @Public()
  @Get('agent/:id.md')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  guide(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() request: Request,
  ) {
    return this.instructions.execute({
      id,
      prefixed: request.originalUrl.startsWith('/fastconteudo/'),
    });
  }

  @Public()
  @Post('agent/:id/activate')
  @HttpCode(200)
  activate(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Headers('authorization') auth?: string,
  ) {
    return this.setup.execute({ id, authorization: auth });
  }

  @Post()
  async handle(
    @Req() request: Request,
    @Res() response: Response,
    @Body() body: unknown,
    @CurrentMcp() principal: McpPrincipal,
  ) {
    const { handleMcpHttp } =
      await import('../../../../../../mcp/src/http.mjs');
    await handleMcpHttp(request, response, body, {
      ...principal,
      port: request.socket.localPort ?? Number(process.env.PORT ?? 3410),
    });
  }

  @Public()
  @Get()
  @Header('Allow', 'POST')
  get() {
    throw new MethodNotAllowedException('Use POST em Streamable HTTP.');
  }
  @Public()
  @Delete()
  @Header('Allow', 'POST')
  remove() {
    throw new MethodNotAllowedException('A conexão não mantém sessão HTTP.');
  }
}
