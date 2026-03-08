import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Sse,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';
import { OuvidoriaService } from './ouvidoria.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';
import { OuvidoriaGateway } from './gateways/ouvidoria.gateway';

@Controller('ouvidoria')
export class OuvidoriaController {
  constructor(
    private readonly ouvidoriaService: OuvidoriaService,
    private readonly ouvidoriaGateway: OuvidoriaGateway,
    private readonly authService: AuthService,
  ) {}

  @Sse('stream')
  async stream(@Query('token') token?: string): Promise<Observable<MessageEvent>> {
    if (!token) {
      throw new UnauthorizedException('Token ausente');
    }

    const payload = await this.authService.verifySseToken(token);
    const role = payload.role.toUpperCase();
    if (!['ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR', 'ZELADOR'].includes(role)) {
      throw new ForbiddenException('Acesso restrito.');
    }

    return this.ouvidoriaGateway.stream(payload.tenantId, role, payload.sub).pipe(
      map((streamPayload) => ({
        data: streamPayload,
      })),
    );
  }

  @Post('moradores')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('MORADOR')
  async createMorador(@Body() createOuvidoriaDto: CreateOuvidoriaDto, @Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.createOuvidoriaMorador(createOuvidoriaDto, userId, req.user.tenantId);
  }

  @Get('moradores')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('MORADOR', 'ADMIN', 'SINDICO_PROFISSIONAL')
  async findMoradores(@Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.listOuvidoriaMoradores(req.user.tenantId, req.user.role, userId);
  }

  @Patch('moradores/:id/responder')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  async responderMorador(
    @Param('id') id: string,
    @Body('respostaAdmin') respostaAdmin: string | undefined,
    @Body('resposta') resposta: string | undefined,
    @Req() req: any,
  ) {
    const textoResposta = respostaAdmin || resposta || '';
    return this.ouvidoriaService.responderOuvidoriaMorador(id, textoResposta, req.user.tenantId);
  }

  @Post('solicitacoes-zelador')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ZELADOR')
  async createSolicitacaoZelador(@Body() dto: CreateOuvidoriaDto, @Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.createSolicitacaoZelador(dto, userId, req.user.tenantId);
  }

  @Get('solicitacoes-zelador')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR')
  async findSolicitacoesZelador(@Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.listSolicitacoesZelador(req.user.tenantId, req.user.role, userId);
  }

  @Patch('solicitacoes-zelador/:id/responder')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  async responderSolicitacaoZelador(
    @Param('id') id: string,
    @Body('respostaAdmin') respostaAdmin: string | undefined,
    @Body('resposta') resposta: string | undefined,
    @Req() req: any,
  ) {
    const textoResposta = respostaAdmin || resposta || '';
    return this.ouvidoriaService.responderSolicitacaoZelador(id, textoResposta, req.user.tenantId);
  }

  // Compatibilidade com endpoints legados
  @Post()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('MORADOR', 'ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR')
  async create(@Body() createOuvidoriaDto: CreateOuvidoriaDto, @Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.ouvidoriaService.create(createOuvidoriaDto, userId, req.user.tenantId, req.user.role);
  }

  @Get()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('MORADOR', 'ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR')
  async findAll(@Req() req: any) {
    const userId = req.user.sub || req.user.id;

    if (req.user.role === 'ADMIN' || req.user.role === 'SINDICO_PROFISSIONAL') {
      return this.ouvidoriaService.findAll(req.user.tenantId);
    }
    return this.ouvidoriaService.findByMorador(userId, req.user.tenantId);
  }

  @Get('meus-pedidos')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('MORADOR', 'ZELADOR')
  async findMyOrders(@Req() req: any) {
    return this.ouvidoriaService.findByMorador(req.user.sub || req.user.id, req.user.tenantId);
  }

  @Patch(':id/responder')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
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
