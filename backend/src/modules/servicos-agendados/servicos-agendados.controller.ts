import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateServicoAgendadoDto } from './dto/create-servico-agendado.dto';
import { FecharServicoAgendadoDto } from './dto/fechar-servico-agendado.dto';
import { ListServicosAgendadosDto } from './dto/list-servicos-agendados.dto';
import { ServicosAgendadosService } from './servicos-agendados.service';

@Controller('servicos-agendados')
@UseGuards(AuthGuard, RolesGuard)
export class ServicosAgendadosController {
  constructor(private readonly servicosAgendadosService: ServicosAgendadosService) {}

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() dto: CreateServicoAgendadoDto, @Req() req: any) {
    return this.servicosAgendadosService.create(dto, req.user);
  }

  @Get()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  findAll(@Query() filters: ListServicosAgendadosDto, @Req() req: any) {
    return this.servicosAgendadosService.findAll(filters, req.user.tenantId);
  }

  @Patch(':id/fechar')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  fechar(@Param('id') id: string, @Body() dto: FecharServicoAgendadoDto, @Req() req: any) {
    return this.servicosAgendadosService.fechar(id, dto, req.user);
  }
}
