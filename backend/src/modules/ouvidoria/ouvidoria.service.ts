import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';

@Injectable()
export class OuvidoriaService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateOuvidoriaDto, moradorId: string) {
    // Adicionamos uma verificação simples para evitar o erro do Prisma
    if (!moradorId) {
       throw new Error('ID do morador não encontrado no token');
    }

    return this.prisma.ouvidoria.create({
      data: {
        assunto: dto.assunto,
        mensagem: dto.mensagem,
        tipo: dto.tipo,
        moradorId: moradorId, // Garantimos que o ID do token seja usado aqui
        status: 'PENDENTE',
      },
    });
  }

  async findAll() {
    return this.prisma.ouvidoria.findMany({
      include: {
        morador: { // Agora o Prisma reconhecerá este campo
          select: { nome: true, apto: true, bloco: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByMorador(moradorId: string) {
    return this.prisma.ouvidoria.findMany({
      where: { moradorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async responder(id: string, respostaAdmin: string) {
    return this.prisma.ouvidoria.update({
      where: { id },
      data: {
        respostaAdmin,
        status: 'RESPONDIDO'
      },
    });
  }
}
