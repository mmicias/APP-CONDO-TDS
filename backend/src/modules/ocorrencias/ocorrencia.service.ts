import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOcorrenciaDto } from './dto/create-ocorrencia.dto';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class OcorrenciasService {
  constructor(private prisma: PrismaService) {}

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

  async create(data: any) {
    return this.prisma.ocorrencia.create({
      data: {
        tenantId: data.tenantId,
        titulo: data.titulo,
        descricao: data.descricao,
        local: data.local,
        fotoURL: data.fotoURL,
        moradorId: data.moradorId,
      },
    });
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

  async updateStatus(id: string, status: string, tenantId: string) {
    const existing = await this.prisma.ocorrencia.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Ocorrência não encontrada');
    }

    return this.prisma.ocorrencia.update({
      where: { id },
      data: { status },
    });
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
