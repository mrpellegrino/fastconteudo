import { Injectable } from '@nestjs/common';
import { SessionsRepository } from '../../infrastructure/repositories/sessions.repository';

@Injectable()
export class LogoutUseCase {
  constructor(private readonly sessions: SessionsRepository) {}
  execute(token: string): Promise<void> {
    this.sessions.revoke(token);
    return Promise.resolve();
  }
}
