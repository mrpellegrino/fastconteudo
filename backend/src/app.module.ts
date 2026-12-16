import { McpModule } from './modules/mcp/mcp.module';
import { AuthModule } from './modules/auth/auth.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { APP_GUARD } from '@nestjs/core';
import {
  AuthorizationGuard,
  AuthorizationService,
} from './common/authorization';
import { PostsModule } from './modules/posts/posts.module';
import { MediaModule } from './modules/media/media.module';
import { SitesModule } from './modules/sites/sites.module';

@Module({
  imports: [AuthModule, PostsModule, MediaModule, SitesModule, McpModule],
  controllers: [AppController],
  providers: [
    AuthorizationService,
    { provide: APP_GUARD, useClass: AuthorizationGuard },
  ],
})
export class AppModule {}
