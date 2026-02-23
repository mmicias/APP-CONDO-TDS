import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Sse,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { map, Observable } from 'rxjs';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTarefaDto } from './dto/create-tarefa.dto';
import { FinalizarTarefaDto } from './dto/finalizar-tarefa.dto';
import { IniciarTarefaDto } from './dto/iniciar-tarefa.dto';
import { ListTarefasDto } from './dto/list-tarefas.dto';
import { UpdateTarefaDto } from './dto/update-tarefa.dto';
import { ZeladoriaGateway } from './gateways/zeladoria.gateway';
import { ZeladoriaService } from './zeladoria.service';

@Controller('zeladoria')
export class ZeladoriaController {
  constructor(
    private readonly zeladoriaService: ZeladoriaService,
    private readonly zeladoriaGateway: ZeladoriaGateway,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  @Sse('tarefas/stream')
  async stream(@Query('token') token?: string): Promise<Observable<MessageEvent>> {
    if (!token) {
      throw new UnauthorizedException('Token ausente');
    }

    try {
      await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Token inválido');
    }

    return this.zeladoriaGateway.stream().pipe(
      map((payload) => ({
        data: payload,
      })),
    );
  }

  @Post('tarefas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() dto: CreateTarefaDto) {
    return this.zeladoriaService.create(dto);
  }

  @Get('tarefas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  findAll(@Query() filters: ListTarefasDto) {
    return this.zeladoriaService.findAll(filters);
  }

  @Patch('tarefas/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(@Param('id') tarefaId: string, @Body() dto: UpdateTarefaDto) {
    return this.zeladoriaService.update(tarefaId, dto);
  }

  @Patch('tarefas/:id/iniciar')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  iniciar(@Param('id') tarefaId: string, @Body() dto: IniciarTarefaDto) {
    return this.zeladoriaService.iniciar(tarefaId, dto);
  }

  @Patch('tarefas/:id/finalizar')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  finalizar(@Param('id') tarefaId: string, @Body() dto: FinalizarTarefaDto) {
    return this.zeladoriaService.finalizar(tarefaId, dto);
  }
}
