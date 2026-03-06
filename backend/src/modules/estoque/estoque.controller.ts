import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateEstoqueItemDto } from './dto/create-estoque-item.dto';
import { CreateEstoqueMovimentoDto } from './dto/create-estoque-movimento.dto';
import { CreateEstoqueSolicitacaoDto } from './dto/create-estoque-solicitacao.dto';
import { ListEstoqueItensDto } from './dto/list-estoque-itens.dto';
import { ListEstoqueMovimentosDto } from './dto/list-estoque-movimentos.dto';
import { ListEstoqueSolicitacoesDto } from './dto/list-estoque-solicitacoes.dto';
import { UpdateEstoqueItemDto } from './dto/update-estoque-item.dto';
import { UpdateEstoqueSolicitacaoStatusDto } from './dto/update-estoque-solicitacao-status.dto';
import { EstoqueService } from './estoque.service';

@Controller('estoque')
@UseGuards(AuthGuard, RolesGuard)
export class EstoqueController {
  constructor(private readonly estoqueService: EstoqueService) {}

  @Post('itens')
  @Roles('ADMIN')
  createItem(@Body() dto: CreateEstoqueItemDto, @Req() req: any) {
    return this.estoqueService.createItem(dto, req.user);
  }

  @Get('itens')
  @Roles('ADMIN', 'ZELADOR')
  listItens(@Query() filters: ListEstoqueItensDto, @Req() req: any) {
    return this.estoqueService.listItens(filters, req.user.tenantId);
  }

  @Patch('itens/:id')
  @Roles('ADMIN')
  updateItem(@Param('id') itemId: string, @Body() dto: UpdateEstoqueItemDto, @Req() req: any) {
    return this.estoqueService.updateItem(itemId, dto, req.user.tenantId);
  }

  @Get('alertas/baixo-estoque')
  @Roles('ADMIN', 'ZELADOR')
  listBaixoEstoque(@Req() req: any) {
    return this.estoqueService.listBaixoEstoque(req.user.tenantId);
  }

  @Post('movimentos')
  @Roles('ADMIN')
  createMovimento(@Body() dto: CreateEstoqueMovimentoDto, @Req() req: any) {
    return this.estoqueService.createMovimento(dto, req.user);
  }

  @Get('movimentos')
  @Roles('ADMIN')
  listMovimentos(@Query() filters: ListEstoqueMovimentosDto, @Req() req: any) {
    return this.estoqueService.listMovimentos(filters, req.user.tenantId);
  }

  @Post('solicitacoes')
  @Roles('ZELADOR')
  createSolicitacao(@Body() dto: CreateEstoqueSolicitacaoDto, @Req() req: any) {
    return this.estoqueService.createSolicitacao(dto, req.user);
  }

  @Get('solicitacoes')
  @Roles('ADMIN', 'ZELADOR')
  listSolicitacoes(@Query() filters: ListEstoqueSolicitacoesDto, @Req() req: any) {
    return this.estoqueService.listSolicitacoes(filters, req.user);
  }

  @Patch('solicitacoes/:id/status')
  @Roles('ADMIN')
  updateSolicitacaoStatus(
    @Param('id') solicitacaoId: string,
    @Body() dto: UpdateEstoqueSolicitacaoStatusDto,
    @Req() req: any,
  ) {
    return this.estoqueService.updateSolicitacaoStatus(solicitacaoId, dto, req.user);
  }
}
