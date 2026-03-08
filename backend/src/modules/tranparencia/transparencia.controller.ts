import { Body, Controller, Get, Post, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTransparenciaDto } from './dto/create-transparencia.dto';
import { TransparenciasService } from './transparencias.service';

@Controller('transparencia')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class TransparenciaController {
  constructor(private readonly transparenciasService: TransparenciasService) {}

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() dto: CreateTransparenciaDto, @Req() req: any) {
    return this.transparenciasService.create(dto, req.user.tenantId);
  }

  @Get()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAll(@Req() req: any) {
    return this.transparenciasService.findAll(req.user.tenantId);
  }
}
