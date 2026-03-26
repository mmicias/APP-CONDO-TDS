import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOcorrenciaDto } from './dto/create-ocorrencia.dto';
import * as fs from 'fs';
import { join } from 'path';
import { NotificacaoOcorrenciaService } from './services/notificacao-ocorrencia.service';

type OcorrenciaActor = {
  id: string;
  role: 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'MORADOR' | 'ZELADOR';
};

@Injectable()
export class OcorrenciasService {
  constructor(
    private prisma: PrismaService,
    private readonly notificacaoService: NotificacaoOcorrenciaService,
  ) {}

  async createOcorrencia(userId: string, dto: CreateOcorrenciaDto, tenantId: string, file?: any) {
    return this.prisma.ocorrencia.create({
      data: {
        tenantId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        local: dto.local || dto.localizacao || '',
        status: 'ABERTO',
        fotoURL: file ? file.path : null,
        morador: { connect: { id: userId } },
      },
    });
  }

  async create(
    data: {
      tenantId: string;
      titulo: string;
      descricao: string;
      local: string;
      fotoURL?: string;
      moradorId: string;
    },
    actor: OcorrenciaActor,
  ) {
    const created = await this.prisma.ocorrencia.create({
      data: {
        tenantId: data.tenantId,
        titulo: data.titulo,
        descricao: data.descricao,
        local: data.local,
        fotoURL: data.fotoURL,
        moradorId: data.moradorId,
      },
    });

    if (actor.role === 'MORADOR' || actor.role === 'ADMIN' || actor.role === 'SINDICO_PROFISSIONAL') {
      await this.notificacaoService.notificarOcorrenciaCriada({
        tenantId: data.tenantId,
        ocorrencia: {
          id: created.id,
          titulo: created.titulo,
          local: created.local,
          status: created.status,
          moradorId: created.moradorId,
        },
      });
    }

    return created;
  }

  async findAll(tenantId: string) {
    return this.prisma.ocorrencia.findMany({
      where: { tenantId },
      include: { morador: { select: { nome: true, apto: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(tenantId: string, moradorId: string) {
    return this.prisma.ocorrencia.findMany({
      where: { tenantId, moradorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(
    id: string,
    status: string,
    tenantId: string,
    atendenteId?: string,
    observacaoAtendimento?: string,
    atendenteRole?: 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'ZELADOR' | 'MORADOR',
  ) {
    const existing = await this.prisma.ocorrencia.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Ocorrência não encontrada');
    }

    const data: {
      status: string;
      observacaoAtendimento?: string | null;
      atendidoPorId?: string | null;
      atendidoPorNome?: string | null;
      atendidoEm?: Date | null;
    } = { status };

    const cleanedObservacao =
      typeof observacaoAtendimento === 'string' ? observacaoAtendimento.trim() : undefined;

    if (status === 'ABERTO') {
      data.observacaoAtendimento = cleanedObservacao || null;
      data.atendidoPorId = null;
      data.atendidoPorNome = null;
      data.atendidoEm = null;
    }

    if (status === 'EM_ANDAMENTO' || status === 'RESOLVIDO') {
      if (!atendenteId) {
        throw new BadRequestException('Atendente inválido para atualização da ocorrência.');
      }

      const atendente = await this.prisma.user.findFirst({
        where: { id: atendenteId, tenantId },
        select: { id: true, nome: true },
      });

      if (!atendente) {
        throw new NotFoundException('Usuário responsável pelo atendimento não encontrado.');
      }

      data.atendidoPorId = atendente.id;
      data.atendidoPorNome = atendente.nome;
      data.atendidoEm = new Date();

      if (typeof cleanedObservacao !== 'undefined') {
        data.observacaoAtendimento = cleanedObservacao || null;
      }
    }

    const updated = await this.prisma.ocorrencia.update({
      where: { id },
      data,
    });

    if (atendenteRole === 'ADMIN' || atendenteRole === 'SINDICO_PROFISSIONAL' || atendenteRole === 'ZELADOR') {
      await this.notificacaoService.notificarStatusAtualizado({
        tenantId,
        ocorrencia: {
          id: updated.id,
          titulo: updated.titulo,
          local: updated.local,
          status: updated.status,
          moradorId: updated.moradorId,
        },
      });
    }

    return updated;
  }

  async remove(id: string, tenantId: string) {
    const ocorrencia = await this.prisma.ocorrencia.findFirst({ where: { id, tenantId } });

    if (!ocorrencia) throw new NotFoundException('Ocorrência não encontrada');

    if (ocorrencia.fotoURL) {
      const fileName = ocorrencia.fotoURL.split('/').pop();
      const ocorrenciasUploadDir = process.env.OCCORRENCIAS_UPLOAD_DIR || 'src/modules/ocorrencias/file_ocorrencia';
      const filePath = join(process.cwd(), ocorrenciasUploadDir, fileName || '');

      if (fileName && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    return this.prisma.ocorrencia.delete({ where: { id } });
  }
}
