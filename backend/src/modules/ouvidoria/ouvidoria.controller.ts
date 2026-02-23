import { Controller, Get, Post, Body, Req, UseGuards, Patch, Param } from '@nestjs/common';
import { OuvidoriaService } from './ouvidoria.service';
import { AuthGuard } from '../auth/auth.guard'; // Ajuste o caminho conforme seu projeto
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';

@Controller('ouvidoria')
@UseGuards(AuthGuard, RolesGuard)
export class OuvidoriaController {
  constructor(private readonly ouvidoriaService: OuvidoriaService) {}

  @Post()
  @Roles('MORADOR', 'ADMIN')
  async create(@Body() createOuvidoriaDto: CreateOuvidoriaDto, @Req() req: any) {
    const userId = req.user.sub || req.user.id;
    // Use o DTO validado e injete o ID do token separadamente
    return this.ouvidoriaService.create(createOuvidoriaDto, userId);
  }

  @Get()
  @Roles('MORADOR', 'ADMIN')
  async findAll(@Req() req: any) {
    const userId = req.user.sub || req.user.id;

    if (req.user.role === 'ADMIN') {
      return this.ouvidoriaService.findAll();
  }
  return this.ouvidoriaService.findByMorador(userId);
}

  @Get('meus-pedidos')
  @Roles('MORADOR')
  async findMyOrders(@Req() req: any) {
    return this.ouvidoriaService.findByMorador(req.user.id);
  }

  @Patch(':id/responder')
  @Roles('ADMIN')
  async responder(
    @Param('id') id: string,
    @Body('respostaAdmin') respostaAdmin?: string,
    @Body('resposta') resposta?: string,
  ) {
    const textoResposta = respostaAdmin || resposta || '';
    return this.ouvidoriaService.responder(id, textoResposta);
  }
}
