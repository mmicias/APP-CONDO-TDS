import { Body, Controller, Delete, Get, Param, Post, UseGuards, Req } from '@nestjs/common';
import { CreateAreaDto } from './dto/create-area.dto';
import { AreasService } from './areas.service';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('areas')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class AreasController {
  constructor(private readonly areasService: AreasService) {}

  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreateAreaDto, @Req() req: any) {
    return this.areasService.create(dto, req.user.tenantId);
  }

  @Get()
  @Roles('ADMIN', 'MORADOR')
  findAll(@Req() req: any) {
    return this.areasService.findAll(req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.areasService.remove(id, req.user.tenantId);
  }
}
