import { Controller, Get } from '@nestjs/common';
import { CondominiosService } from './condominios.service';

@Controller('condominios')
export class CondominiosController {
  constructor(private readonly condominiosService: CondominiosService) {}

  @Get('public')
  listPublic() {
    return this.condominiosService.listPublic();
  }
}
