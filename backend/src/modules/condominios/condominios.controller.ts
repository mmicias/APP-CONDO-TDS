import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { CondominiosService } from './condominios.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateCondominioDto } from './dto/update-condominio.dto';
import { CreateCondominioDto } from './dto/create-condominio.dto';
import { AdminUpdateCondominioDto } from './dto/admin-update-condominio.dto';
import { SetCondominioStatusDto } from './dto/set-condominio-status.dto';

@Controller('condominios')
export class CondominiosController {
  constructor(private readonly condominiosService: CondominiosService) {}

  @Get('public')
  listPublic() {
    return this.condominiosService.listPublic();
  }

  @Get('current')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR', 'ZELADOR')
  getCurrent(@Req() req: any) {
    return this.condominiosService.getCurrent(req.user.tenantId);
  }

  @Patch('current')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL')
  updateCurrent(@Body() data: UpdateCondominioDto, @Req() req: any) {
    return this.condominiosService.updateCurrent(req.user.tenantId, data);
  }

  @Get('accessible')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  listAccessible(@Req() req: any) {
    return this.condominiosService.listAccessible(req.user.sub, req.user.role, req.user.tenantId);
  }

  @Get('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  listAll() {
    return this.condominiosService.listAll();
  }

  @Post('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  createGlobal(@Body() data: CreateCondominioDto) {
    return this.condominiosService.createGlobal(data);
  }

  @Patch('admin/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  updateById(@Param('id') id: string, @Body() data: AdminUpdateCondominioDto) {
    return this.condominiosService.updateById(id, data);
  }

  @Patch('admin/:id/status')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  setStatus(@Param('id') id: string, @Body() data: SetCondominioStatusDto) {
    return this.condominiosService.setStatus(id, data.ativo);
  }
}
