import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { CondominiosService } from './condominios.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateCondominioDto } from './dto/update-condominio.dto';

@Controller('condominios')
export class CondominiosController {
  constructor(private readonly condominiosService: CondominiosService) {}

  @Get('public')
  listPublic() {
    return this.condominiosService.listPublic();
  }

  @Get('current')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  getCurrent(@Req() req: any) {
    return this.condominiosService.getCurrent(req.user.tenantId);
  }

  @Patch('current')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  updateCurrent(@Body() data: UpdateCondominioDto, @Req() req: any) {
    return this.condominiosService.updateCurrent(req.user.tenantId, data);
  }
}
