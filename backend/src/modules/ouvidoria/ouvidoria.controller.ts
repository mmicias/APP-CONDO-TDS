import { Controller, Get, Post, Body, Req, UseGuards, Patch, Param } from '@nestjs/common';
import { OuvidoriaService } from './ouvidoria.service';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';

@Controller('ouvidoria')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class OuvidoriaController {
  constructor(private readonly ouvidoriaService: OuvidoriaService) {}

  @Post()
  @Roles('MORADOR', 'ADMIN')
  async create(@Body() createOuvidoriaDto: CreateOuvidoriaDto, @Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.create(createOuvidoriaDto, userId, req.user.tenantId);
  }

  @Get()
  @Roles('MORADOR', 'ADMIN')
  async findAll(@Req() req: any) {
    const userId = req.user.sub || req.user.id;

    if (req.user.role === 'ADMIN') {
      return this.ouvidoriaService.findAll(req.user.tenantId);
    }
    return this.ouvidoriaService.findByMorador(userId, req.user.tenantId);
  }

  @Get('meus-pedidos')
  @Roles('MORADOR')
  async findMyOrders(@Req() req: any) {
    return this.ouvidoriaService.findByMorador(req.user.sub || req.user.id, req.user.tenantId);
  }

  @Patch(':id/responder')
  @Roles('ADMIN')
  async responder(
    @Param('id') id: string,
    @Body('respostaAdmin') respostaAdmin: string | undefined,
    @Body('resposta') resposta: string | undefined,
    @Req() req: any,
  ) {
    const textoResposta = respostaAdmin || resposta || '';
    return this.ouvidoriaService.responder(id, textoResposta, req.user.tenantId);
  }
}
