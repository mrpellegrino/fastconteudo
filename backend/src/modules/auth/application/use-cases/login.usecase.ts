import { Injectable, UnauthorizedException } from '@nestjs/common';
import { compare, hashSync } from 'bcryptjs';
import { createHash } from 'node:crypto';
import { SessionsRepository } from '../../infrastructure/repositories/sessions.repository';
import type { LoginDto, SessionDto } from '../../presentation/dtos/login.dto';

// Pré-hash de tamanho fixo para não truncar senhas UTF-8 no limite de 72 bytes do bcrypt.
function passwordInput(password: string): string {
  return createHash('sha256').update(password).digest('base64');
}

@Injectable()
export class LoginUseCase {
  private readonly username: string;
  private readonly passwordHash: string;
  constructor(private readonly sessions: SessionsRepository) {
    const username = process.env.ADMIN_USERNAME?.trim();
    const password = process.env.ADMIN_PASSWORD;
    if (
      !username ||
      username.length > 128 ||
      !password ||
      [...password.trim()].length < 12 ||
      password.length > 1024
    )
      throw new Error(
        'Configure ADMIN_USERNAME (até 128 caracteres) e ADMIN_PASSWORD (12 a 1024 caracteres).',
      );
    this.username = username;
    this.passwordHash = hashSync(passwordInput(password), 12);
    delete process.env.ADMIN_PASSWORD;
  }
  async execute(input: LoginDto): Promise<SessionDto> {
    const valid = await compare(
      passwordInput(input.password),
      this.passwordHash,
    );
    if (!valid || input.username !== this.username)
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    return { token: this.sessions.create() };
  }
}
