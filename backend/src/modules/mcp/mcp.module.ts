import { CreateConnectionUseCase } from './application/use-cases/create-connection.usecase';
import { RevokeConnectionUseCase } from './application/use-cases/revoke-connection.usecase';
import { ListConnectionsUseCase } from './application/use-cases/list-connections.usecase';
import { InstallationGuideUseCase } from './application/use-cases/installation-guide.usecase';
import { Module } from '@nestjs/common';
import { SitesModule } from '../sites/sites.module';
import { ConnectionsRepository } from './infrastructure/repositories/connections.repository';
import { ConnectionAccess } from './authorization/connection-access';

import { ActivateConnectionUseCase } from './application/use-cases/activate-connection.usecase';
import { ConnectionsController } from './presentation/controllers/connections.controller';
import { McpController } from './presentation/controllers/mcp.controller';

@Module({
  imports: [SitesModule],
  controllers: [ConnectionsController, McpController],
  providers: [
    ConnectionsRepository,
    ConnectionAccess,
    CreateConnectionUseCase,
    RevokeConnectionUseCase,
    ListConnectionsUseCase,
    InstallationGuideUseCase,
    ActivateConnectionUseCase,
  ],
  exports: [ConnectionAccess],
})
export class McpModule {}
