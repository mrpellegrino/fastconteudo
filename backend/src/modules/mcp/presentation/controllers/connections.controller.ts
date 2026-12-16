import { CreateConnectionUseCase } from '../../application/use-cases/create-connection.usecase';
import { RevokeConnectionUseCase } from '../../application/use-cases/revoke-connection.usecase';
import { ListConnectionsUseCase } from '../../application/use-cases/list-connections.usecase';
import { Body, Controller, Get, Param, Post, HttpCode } from '@nestjs/common';
import { SiteIdDto } from '../../../sites/presentation/dtos/site.dto';
import { ConnectionKeyDto, CreateConnectionDto } from '../dtos/connection.dto';

@Controller('admin/sites')
export class ConnectionsController {
  constructor(
    private readonly createConnection: CreateConnectionUseCase,
    private readonly listConnections: ListConnectionsUseCase,
    private readonly revokeConnection: RevokeConnectionUseCase,
  ) {}
  @Get(':site/connections')
  list(@Param() params: SiteIdDto) {
    return this.listConnections.execute(params);
  }
  @Post(':site/connections')
  create(@Param() params: SiteIdDto, @Body() body: CreateConnectionDto) {
    return this.createConnection.execute({ site: params.site, data: body });
  }
  @Post(':site/connections/:id/revoke')
  @HttpCode(200)
  revoke(@Param() key: ConnectionKeyDto) {
    return this.revokeConnection.execute(key);
  }
}
