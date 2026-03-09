import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Request,
  Sse,
  UploadedFiles,
  UnauthorizedException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { map, Observable } from 'rxjs';
import * as fs from 'fs';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTarefaDto } from './dto/create-tarefa.dto';
import { CreateRotinaDto } from './dto/create-rotina.dto';
import { FinalizarTarefaDto } from './dto/finalizar-tarefa.dto';
import { ListChecklistSemanalDto } from './dto/list-checklist-semanal.dto';
import { ListTarefasDto } from './dto/list-tarefas.dto';
import { UpdateRotinaDto } from './dto/update-rotina.dto';
import { UpdateTarefaDto } from './dto/update-tarefa.dto';
import { AvaliarTarefaDto } from './dto/avaliar-tarefa.dto';
import { ZeladoriaGateway } from './gateways/zeladoria.gateway';
import { ZeladoriaService } from './zeladoria.service';

const zeladoriaUploadDir = join(process.cwd(), process.env.ZELADORIA_UPLOAD_DIR || 'uploads/zeladoria');
const maxZeladoriaUploadSize = Number(process.env.MAX_ZELADORIA_UPLOAD_SIZE || 20 * 1024 * 1024);
const allowedZeladoriaMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
]);
const allowedZeladoriaExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.heic',
  '.heif',
  '.mp4',
  '.webm',
  '.ogg',
  '.mov',
]);

const zeladoriaUploadOptions = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(zeladoriaUploadDir, { recursive: true });
      cb(null, zeladoriaUploadDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${uniqueSuffix}${extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: {
    fileSize: maxZeladoriaUploadSize,
    files: 20,
  },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
    const mimeType = file.mimetype.toLowerCase();
    const extension = extname(file.originalname).toLowerCase();

    if (allowedZeladoriaMimeTypes.has(mimeType) && allowedZeladoriaExtensions.has(extension)) {
      cb(null, true);
      return;
    }

    cb(new BadRequestException('Formato de arquivo não suportado. Use imagem ou vídeo.'), false);
  },
};

@Controller('zeladoria')
export class ZeladoriaController {
  constructor(
    private readonly zeladoriaService: ZeladoriaService,
    private readonly zeladoriaGateway: ZeladoriaGateway,
    private readonly authService: AuthService,
  ) {}

  @Sse('tarefas/stream')
  async stream(@Query('token') token?: string): Promise<Observable<MessageEvent>> {
    if (!token) {
      throw new UnauthorizedException('Token ausente');
    }

    const payload = await this.authService.verifySseToken(token);
    if (!['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR'].includes(payload.role.toUpperCase())) {
      throw new ForbiddenException('Acesso restrito.');
    }

    return this.zeladoriaGateway.stream(payload.tenantId, payload.role.toUpperCase()).pipe(
      map((streamPayload) => ({
        data: streamPayload,
      })),
    );
  }

  @Post('tarefas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() dto: CreateTarefaDto, @Request() req: any) {
    return this.zeladoriaService.create(dto, req.user.tenantId);
  }

  @Get('tarefas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR')
  findAll(@Query() filters: ListTarefasDto, @Request() req: any) {
    return this.zeladoriaService.findAll(filters, req.user.tenantId);
  }

  @Get('profissional/dashboard')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('SINDICO_PROFISSIONAL')
  getProfessionalDashboard(@Request() req: { user: { sub: string } }) {
    return this.zeladoriaService.getProfessionalDashboard(req.user.sub);
  }

  @Get('checklist/semana')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR')
  listarChecklistSemanal(@Query() query: ListChecklistSemanalDto, @Request() req: any) {
    return this.zeladoriaService.listarChecklistSemanal(req.user.tenantId, query.weekStart);
  }

  @Get('rotinas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL')
  listarRotinas(@Request() req: any) {
    return this.zeladoriaService.listarRotinas(req.user.tenantId);
  }

  @Post('rotinas')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL')
  criarRotina(@Body() dto: CreateRotinaDto, @Request() req: any) {
    return this.zeladoriaService.criarRotina(dto, req.user.tenantId);
  }

  @Patch('rotinas/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL')
  atualizarRotina(@Param('id') rotinaId: string, @Body() dto: UpdateRotinaDto, @Request() req: any) {
    return this.zeladoriaService.atualizarRotina(rotinaId, dto, req.user.tenantId);
  }

  @Patch('checklist/items/:id/toggle')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ZELADOR')
  alternarChecklistItem(
    @Param('id') checklistItemId: string,
    @Request() req: { user: { sub: string; tenantId: string } },
  ) {
    return this.zeladoriaService.alternarChecklistItem(checklistItemId, req.user.sub, req.user.tenantId);
  }

  @Patch('checklist/items/:id/evidencias')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ZELADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'anexosConclusao', maxCount: 10 },
      ],
      zeladoriaUploadOptions,
    ),
  )
  atualizarChecklistEvidencias(
    @Param('id') checklistItemId: string,
    @UploadedFiles() files: { anexosConclusao?: Express.Multer.File[] },
    @Request() req: { user: { sub: string; tenantId: string } },
  ) {
    return this.zeladoriaService.atualizarChecklistEvidencias(checklistItemId, req.user.sub, req.user.tenantId, files || {});
  }

  @Patch('tarefas/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  update(@Param('id') tarefaId: string, @Body() dto: UpdateTarefaDto, @Request() req: any) {
    return this.zeladoriaService.update(tarefaId, dto, req.user.tenantId);
  }

  @Patch('tarefas/:id/receber')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ZELADOR')
  receber(@Param('id') tarefaId: string, @Request() req: { user: { sub: string; tenantId: string } }) {
    return this.zeladoriaService.receber(tarefaId, req.user.sub, req.user.tenantId);
  }

  @Patch('tarefas/:id/iniciar')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ZELADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'anexosAntes', maxCount: 10 },
      ],
      zeladoriaUploadOptions,
    ),
  )
  iniciar(
    @Param('id') tarefaId: string,
    @UploadedFiles() files: { anexosAntes?: Express.Multer.File[] },
    @Request() req: { user: { sub: string; tenantId: string } },
  ) {
    return this.zeladoriaService.iniciar(tarefaId, req.user.sub, req.user.tenantId, files || {});
  }

  @Patch('tarefas/:id/finalizar')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ZELADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'anexosAntes', maxCount: 10 },
        { name: 'anexosDepois', maxCount: 10 },
      ],
      zeladoriaUploadOptions,
    ),
  )
  finalizar(
    @Param('id') tarefaId: string,
    @Body() dto: FinalizarTarefaDto,
    @UploadedFiles() files: { anexosAntes?: Express.Multer.File[]; anexosDepois?: Express.Multer.File[] },
    @Request() req: { user: { sub: string; tenantId: string } },
  ) {
    return this.zeladoriaService.finalizar(tarefaId, dto, req.user.sub, req.user.tenantId, files || {});
  }

  @Patch('tarefas/:id/avaliar')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  avaliar(@Param('id') tarefaId: string, @Body() dto: AvaliarTarefaDto, @Request() req: any) {
    return this.zeladoriaService.avaliar(tarefaId, dto, req.user.tenantId);
  }
}
