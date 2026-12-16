import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { Public } from '../../../../common/authorization';
import { LoginUseCase } from '../../application/use-cases/login.usecase';
import { LogoutUseCase } from '../../application/use-cases/logout.usecase';
import { LoginDto } from '../dtos/login.dto';

@Controller('admin')
export class AuthController {
  constructor(
    private readonly login: LoginUseCase,
    private readonly logout: LogoutUseCase,
  ) {}
  @Public()
  @HttpCode(200)
  @Post('login')
  signIn(@Body() data: LoginDto) {
    return this.login.execute(data);
  }
  @HttpCode(204)
  @Post('logout')
  signOut(@Headers('authorization') authorization: string) {
    return this.logout.execute(authorization.slice('Bearer '.length));
  }
}
