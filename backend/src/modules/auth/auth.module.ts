import { Module } from '@nestjs/common';
import { LoginUseCase } from './application/use-cases/login.usecase';
import { LogoutUseCase } from './application/use-cases/logout.usecase';
import { SessionsRepository } from './infrastructure/repositories/sessions.repository';
import { AuthController } from './presentation/controllers/auth.controller';

@Module({
  controllers: [AuthController],
  providers: [LoginUseCase, LogoutUseCase, SessionsRepository],
  exports: [SessionsRepository],
})
export class AuthModule {}
