import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';

const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class SessionsRepository {
  private readonly sessions = new Map<string, number>();

  create(): string {
    const now = Date.now();
    for (const [key, expires] of this.sessions) {
      if (expires <= now) this.sessions.delete(key);
    }
    if (this.sessions.size >= 32)
      this.sessions.delete([...this.sessions.keys()][0]);
    const token = 'fc_session_' + randomBytes(32).toString('base64url');
    this.sessions.set(digest(token), now + 8 * 60 * 60 * 1000);
    return token;
  }

  valid(token: string): boolean {
    return (this.sessions.get(digest(token)) ?? 0) > Date.now();
  }

  revoke(token: string): void {
    this.sessions.delete(digest(token));
  }
}
