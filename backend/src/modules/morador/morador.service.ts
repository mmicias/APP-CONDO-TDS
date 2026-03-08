import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, StatusMoradorAviso } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateMoradorAvisoDto } from './dto/create-morador-aviso.dto';
import { ListMoradorAvisosDto } from './dto/list-morador-avisos.dto';
import { UpdateMoradorAvisoDto } from './dto/update-morador-aviso.dto';
import { MoradorGateway } from './gateways/morador.gateway';
import { NotificacaoMoradorService } from './services/notificacao-morador.service';

type AuthUser = {
  sub: string;
  role: 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'MORADOR' | 'ZELADOR';
  tenantId: string;
};

type UploadGroups = {
  fotosAntes?: Express.Multer.File[];
  fotosDepois?: Express.Multer.File[];
};

@Injectable()
export class MoradorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: MoradorGateway,
    private readonly notificacaoService: NotificacaoMoradorService,
  ) {}

  async create(user: AuthUser, dto: CreateMoradorAvisoDto, uploads: UploadGroups) {
    const beforePhotos = (uploads.fotosAntes || []).map((f) => ({
      tipo: 'ANTES' as const,
      url: `/uploads/morador/${f.filename}`,
      tenantId: user.tenantId,
    }));
    const afterPhotos = (uploads.fotosDepois || []).map((f) => ({
      tipo: 'DEPOIS' as const,
      url: `/uploads/morador/${f.filename}`,
      tenantId: user.tenantId,
    }));

    const aviso = await this.prisma.moradorAviso.create({
      data: {
        tenantId: user.tenantId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        detalhes: dto.detalhes,
        tipo: dto.tipo ?? 'INFORME',
        status: dto.status ?? 'INICIADO',
        moradorId: user.sub,
        fotos: {
          create: [...beforePhotos, ...afterPhotos],
        },
      },
      include: {
        morador: { select: { id: true, nome: true, apto: true, bloco: true } },
        fotos: { orderBy: { createdAt: 'asc' } },
      },
    });

    await this.publicarAtualizacao('created', aviso, user);
    return aviso;
  }

  async findAll(user: AuthUser, filters: ListMoradorAvisosDto) {
    const where: Prisma.MoradorAvisoWhereInput = {
      tenantId: user.tenantId,
    };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'createdAt';
    const sortOrder = filters.sortOrder ?? 'desc';

    if (filters.status) where.status = filters.status;
    if (filters.tipo) where.tipo = filters.tipo;

    if (filters.q) {
      where.OR = [
        { titulo: { contains: filters.q, mode: 'insensitive' } },
        { descricao: { contains: filters.q, mode: 'insensitive' } },
        { detalhes: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    if (!this.isAdministrativeScope(user)) {
      where.moradorId = user.sub;
    }

    const [items, total] = await Promise.all([
      this.prisma.moradorAviso.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
        include: {
          morador: { select: { id: true, nome: true, apto: true, bloco: true } },
          fotos: { orderBy: { createdAt: 'asc' } },
        },
      }),
      this.prisma.moradorAviso.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        sortBy,
        sortOrder,
      },
    };
  }

  async update(user: AuthUser, avisoId: string, dto: UpdateMoradorAvisoDto, uploads: UploadGroups) {
    const avisoAtual = await this.getAvisoOrFail(avisoId, user.tenantId);
    this.validatePermission(user, avisoAtual.moradorId);

    const beforePhotos = (uploads.fotosAntes || []).map((f) => ({
      tipo: 'ANTES' as const,
      url: `/uploads/morador/${f.filename}`,
      tenantId: user.tenantId,
    }));
    const afterPhotos = (uploads.fotosDepois || []).map((f) => ({
      tipo: 'DEPOIS' as const,
      url: `/uploads/morador/${f.filename}`,
      tenantId: user.tenantId,
    }));

    const aviso = await this.prisma.moradorAviso.update({
      where: { id: avisoId },
      data: {
        ...dto,
        fotos:
          beforePhotos.length || afterPhotos.length
            ? { create: [...beforePhotos, ...afterPhotos] }
            : undefined,
      },
      include: {
        morador: { select: { id: true, nome: true, apto: true, bloco: true } },
        fotos: { orderBy: { createdAt: 'asc' } },
      },
    });

    await this.publicarAtualizacao('updated', aviso, user);
    return aviso;
  }

  async updateStatus(user: AuthUser, avisoId: string, status: StatusMoradorAviso) {
    const avisoAtual = await this.getAvisoOrFail(avisoId, user.tenantId);
    this.validatePermission(user, avisoAtual.moradorId);

    const aviso = await this.prisma.moradorAviso.update({
      where: { id: avisoId },
      data: { status },
      include: {
        morador: { select: { id: true, nome: true, apto: true, bloco: true } },
        fotos: { orderBy: { createdAt: 'asc' } },
      },
    });

    await this.publicarAtualizacao('status_changed', aviso, user);
    return aviso;
  }

  private async getAvisoOrFail(avisoId: string, tenantId: string) {
    const aviso = await this.prisma.moradorAviso.findFirst({ where: { id: avisoId, tenantId } });
    if (!aviso) throw new NotFoundException('Aviso não encontrado');
    return aviso;
  }

  private validatePermission(user: AuthUser, moradorId: string) {
    if (this.isAdministrativeScope(user)) return;
    if (user.sub !== moradorId) {
      throw new ForbiddenException('Você não tem permissão para alterar este aviso');
    }
  }

  private isAdministrativeScope(user: AuthUser) {
    return user.role === 'ADMIN' || user.role === 'SINDICO_PROFISSIONAL';
  }

  private async publicarAtualizacao(
    action: 'created' | 'updated' | 'status_changed',
    aviso: {
      id: string;
      titulo: string;
      tipo: string;
      status: string;
      tenantId: string;
    },
    user: AuthUser,
  ) {
    this.gateway.emitAvisoEvent({ action, avisoId: aviso.id, status: aviso.status, tenantId: aviso.tenantId });
    await this.notificacaoService.notificarMudancaAviso({
      tenantId: aviso.tenantId,
      avisoId: aviso.id,
      titulo: aviso.titulo,
      tipo: aviso.tipo,
      status: aviso.status,
      action,
      actorRole: user.role,
    });
  }
}
