import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateWhatsappGrupoSolicitacaoDto } from './dto/create-whatsapp-grupo-solicitacao.dto';
import { ListWhatsappGrupoSolicitacoesDto } from './dto/list-whatsapp-grupo-solicitacoes.dto';
import { UpdateWhatsappGrupoSolicitacaoStatusDto } from './dto/update-whatsapp-grupo-solicitacao-status.dto';
import { WhatsappGrupoService } from './whatsapp-grupo.service';

@Controller('whatsapp-grupo')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class WhatsappGrupoController {
  constructor(private readonly whatsappGrupoService: WhatsappGrupoService) {}

  @Post('solicitacoes')
  @Roles('MORADOR')
  criarSolicitacao(@Req() req: any, @Body() dto: CreateWhatsappGrupoSolicitacaoDto) {
    return this.whatsappGrupoService.criarSolicitacao(req.user, dto);
  }

  @Get('solicitacoes')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  listarSolicitacoesAdmin(@Req() req: any, @Query() filters: ListWhatsappGrupoSolicitacoesDto) {
    return this.whatsappGrupoService.listarSolicitacoesAdmin(req.user, filters);
  }

  @Get('minhas-solicitacoes')
  @Roles('MORADOR')
  listarMinhasSolicitacoes(@Req() req: any) {
    return this.whatsappGrupoService.listarMinhasSolicitacoes(req.user);
  }

  @Patch('solicitacoes/:id/status')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  atualizarStatus(@Param('id') id: string, @Body() dto: UpdateWhatsappGrupoSolicitacaoStatusDto, @Req() req: any) {
    return this.whatsappGrupoService.atualizarStatus(id, dto, req.user);
  }
}
