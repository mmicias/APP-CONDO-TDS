import { Controller, Get, Post, Body, Patch, Delete, Param, UseGuards } from '@nestjs/common';
import { ComunicadosService } from './comunicado.service';
import { CreateComunicadoDto } from './dto/create-comunicado.dto';
import { Roles } from '../auth/roles.decorator';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';

@Controller('comunicados')
@UseGuards(AuthGuard, RolesGuard)
export class ComunicadosController {
  constructor(private readonly comunicadosService: ComunicadosService) {}

  @Get()
  findAll() {
    return this.comunicadosService.findAll();
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() createComunicadoDto: CreateComunicadoDto) {
    return this.comunicadosService.create(createComunicadoDto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() updateData: any) {
    return this.comunicadosService.update(id, updateData);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.comunicadosService.remove(id);
  }
}