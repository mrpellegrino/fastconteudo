import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { APP_GUARD } from '@nestjs/core';
import {
  AuthorizationGuard,
  AuthorizationService,
} from './common/authorization';
import { PostsModule } from './modules/posts/posts.module';
import { MediaModule } from './modules/media/media.module';

@Module({
  imports: [PostsModule, MediaModule],
  controllers: [AppController],
  providers: [
    AuthorizationService,
    { provide: APP_GUARD, useClass: AuthorizationGuard },
  ],
})
export class AppModule {}
