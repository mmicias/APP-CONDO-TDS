import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTransparenciaDto } from './dto/create-transparencia.dto';
import { TransparenciasService } from './transparencias.service';

@Controller('transparencia')
@UseGuards(AuthGuard, RolesGuard)
export class TransparenciaController {
  constructor(private readonly transparenciasService: TransparenciasService) {}

  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreateTransparenciaDto) {
    return this.transparenciasService.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'MORADOR')
  findAll() {
    return this.transparenciasService.findAll();
  }
}
