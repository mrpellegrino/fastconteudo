import { Controller, Get } from '@nestjs/common';
import { Public } from './common/authorization';

@Controller()
export class AppController {
  @Public()
  @Get('health')
  health(): { status: string } {
    return { status: 'ok' };
  }
}
