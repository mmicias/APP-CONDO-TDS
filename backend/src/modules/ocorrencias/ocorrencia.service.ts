import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOcorrenciaDto } from './dto/create-ocorrencia.dto';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class OcorrenciasService {
  constructor(private prisma: PrismaService) {}

  async createOcorrencia(userId: string, dto: CreateOcorrenciaDto, file?: any) {
    return this.prisma.ocorrencia.create({
      data: {
        titulo: dto.titulo,
        descricao: dto.descricao,
        local: dto.localizacao, // Verifique se no schema.prisma o campo é 'local' ou 'localizacao'
        status: 'ABERTO',
        fotoURL: file ? file.path : null,
        morador: { connect: { id: userId } },
      },
    });
  }

  async create(data: any) {
    return this.prisma.ocorrencia.create({
      data: {
        titulo: data.titulo,
        descricao: data.descricao,
        local: data.local,
        fotoURL: data.fotoURL,
        moradorId: data.moradorId // Agora reconhecido após o db push
      }
    });
  }

  async findAll() {
    return this.prisma.ocorrencia.findMany({
      include: { morador: { select: { nome: true, apto: true } } },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByUser(moradorId: string) { 
    return this.prisma.ocorrencia.findMany({
      where: { moradorId: moradorId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async updateStatus(id: string, status: string) { 
    return this.prisma.ocorrencia.update({
      where: { id },
      data: { status }
    });
  }

  async remove(id: string) {
    const ocorrencia = await this.prisma.ocorrencia.findUnique({ where: { id } });

    if (!ocorrencia) throw new NotFoundException('Ocorrência não encontrada');

    if (ocorrencia.fotoURL) {
      const fileName = ocorrencia.fotoURL.split('/').pop();
      const filePath = join(process.cwd(), 'src/modules/ocorrencias/file_ocorrencia', fileName);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath); // Deleta o arquivo físico
      }
    }

    return this.prisma.ocorrencia.delete({ where: { id } });
  }
}