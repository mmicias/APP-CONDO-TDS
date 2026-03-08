import { Controller, Get, Post, Body, Patch, Delete, Param, UseGuards, Req, Query } from '@nestjs/common';
import { ComunicadosService } from './comunicado.service';
import { CreateComunicadoDto } from './dto/create-comunicado.dto';
import { Roles } from '../auth/roles.decorator';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';

@Controller('comunicados')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class ComunicadosController {
  constructor(private readonly comunicadosService: ComunicadosService) {}

  @Get()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAll(@Req() req: any, @Query('includeHidden') includeHidden?: string) {
    const allowHidden = req.user?.role === 'ADMIN' && String(includeHidden).toLowerCase() === 'true';
    return this.comunicadosService.findAll(req.user.tenantId, { includeHidden: allowHidden });
  }

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() createComunicadoDto: CreateComunicadoDto, @Req() req: any) {
    return this.comunicadosService.create(createComunicadoDto, req.user.tenantId);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  update(@Param('id') id: string, @Body() updateData: any, @Req() req: any) {
    return this.comunicadosService.update(id, updateData, req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.comunicadosService.remove(id, req.user.tenantId);
  }
}
