import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTelefoneUtilDto } from './dto/create-telefone-util.dto';
import { UpdateTelefoneUtilDto } from './dto/update-telefone-util.dto';
import { TelefonesUteisService } from './telefones-uteis.service';

@Controller('telefones-uteis')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class TelefonesUteisController {
  constructor(private readonly service: TelefonesUteisService) {}

  @Get()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAll(@Req() req: any) {
    return this.service.findAll(req.user.tenantId);
  }

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() dto: CreateTelefoneUtilDto, @Req() req: any) {
    return this.service.create(dto, req.user.tenantId);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  update(@Param('id') id: string, @Body() dto: UpdateTelefoneUtilDto, @Req() req: any) {
    return this.service.update(id, dto, req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.service.remove(id, req.user.tenantId);
  }
}
