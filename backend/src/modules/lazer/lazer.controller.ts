import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { LazerService } from './lazer.service';
import { UpdatePiscinaStatusDto } from './dto/update-piscina-status.dto';
import { ListReservasLazerDto } from './dto/list-reservas-lazer.dto';
import { CreateReservaLazerDto } from './dto/create-reserva-lazer.dto';
import { ListAreasComunsLazerDto } from './dto/list-areas-comuns-lazer.dto';
import { CreateAreaComumLazerDto } from './dto/create-area-comum-lazer.dto';
import { UpdateAreaComumLazerDto } from './dto/update-area-comum-lazer.dto';

@Controller('lazer')
@UseGuards(AuthGuard, RolesGuard)
export class LazerController {
  constructor(private readonly lazerService: LazerService) {}

  @Get('piscina/status')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR')
  getPiscinaStatus(@Req() req: any, @Query('tenantId') tenantId?: string) {
    return this.lazerService.getPiscinaStatus(req.user, tenantId);
  }

  @Patch('piscina/status')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  updatePiscinaStatus(@Req() req: any, @Body() body: UpdatePiscinaStatusDto, @Query('tenantId') tenantId?: string) {
    return this.lazerService.updatePiscinaStatus(req.user, body, tenantId);
  }

  @Get('areas-comuns')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR')
  listAreasComuns(@Req() req: any, @Query() query: ListAreasComunsLazerDto) {
    return this.lazerService.listAreasComuns(req.user, query);
  }

  @Get('locais-condominio')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR')
  listOperationalLocations(@Req() req: any, @Query('tenantId') tenantId?: string) {
    return this.lazerService.listOperationalLocations(req.user, tenantId);
  }

  @Post('areas-comuns')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  createAreaComum(
    @Req() req: any,
    @Body() body: CreateAreaComumLazerDto,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.lazerService.createAreaComum(req.user, body, tenantId);
  }

  @Patch('areas-comuns/:id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  updateAreaComum(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: UpdateAreaComumLazerDto,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.lazerService.updateAreaComum(req.user, id, body, tenantId);
  }

  @Get('reservas')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR')
  listReservas(@Req() req: any, @Query() query: ListReservasLazerDto) {
    return this.lazerService.listReservas(req.user, query);
  }

  @Post('reservas')
  @Roles('MORADOR')
  createReserva(@Req() req: any, @Body() body: CreateReservaLazerDto) {
    return this.lazerService.createReserva(req.user, body);
  }

  @Patch('reservas/:id/cancelar')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  cancelarReserva(@Req() req: any, @Param('id') id: string) {
    return this.lazerService.cancelarReserva(req.user, id);
  }
}
