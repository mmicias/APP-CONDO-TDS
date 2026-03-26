import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, StatusMoradorAviso, StatusMoradorMural } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateMoradorAvisoDto } from './dto/create-morador-aviso.dto';
import { CreateMoradorMuralPostDto } from './dto/create-morador-mural-post.dto';
import { ListMoradorAvisosDto } from './dto/list-morador-avisos.dto';
import { ListMoradorMuralPostsDto } from './dto/list-morador-mural-posts.dto';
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
  imagem?: Express.Multer.File[];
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

  async createMuralPost(user: AuthUser, dto: CreateMoradorMuralPostDto, uploads: UploadGroups) {
    const imagem = uploads.imagem?.[0];

    const post = await this.prisma.moradorMuralPost.create({
      data: {
        tenantId: user.tenantId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        categoria: dto.categoria ?? 'ACHADOS_PERDIDOS',
        localReferencia: dto.localReferencia || null,
        contato: dto.contato || null,
        imagemUrl: imagem ? `/uploads/morador/${imagem.filename}` : null,
        moradorId: user.sub,
      },
      include: {
        morador: { select: { id: true, nome: true, apto: true, bloco: true } },
      },
    });

    this.gateway.emitMuralEvent({
      kind: 'mural',
      action: 'created',
      resourceId: post.id,
      status: post.status,
      tenantId: post.tenantId,
    });

    return post;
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

  async findAllMuralPosts(user: AuthUser, filters: ListMoradorMuralPostsDto) {
    const where: Prisma.MoradorMuralPostWhereInput = {
      tenantId: user.tenantId,
    };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'createdAt';
    const sortOrder = filters.sortOrder ?? 'desc';

    if (filters.status) where.status = filters.status;
    if (filters.categoria) where.categoria = filters.categoria;

    if (filters.q) {
      where.OR = [
        { titulo: { contains: filters.q, mode: 'insensitive' } },
        { descricao: { contains: filters.q, mode: 'insensitive' } },
        { localReferencia: { contains: filters.q, mode: 'insensitive' } },
        { contato: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.moradorMuralPost.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
        include: {
          morador: { select: { id: true, nome: true, apto: true, bloco: true } },
        },
      }),
      this.prisma.moradorMuralPost.count({ where }),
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

  async updateMuralPostStatus(user: AuthUser, postId: string, status: StatusMoradorMural) {
    const postAtual = await this.getMuralPostOrFail(postId, user.tenantId);
    this.validatePermission(user, postAtual.moradorId);

    const post = await this.prisma.moradorMuralPost.update({
      where: { id: postId },
      data: { status },
      include: {
        morador: { select: { id: true, nome: true, apto: true, bloco: true } },
      },
    });

    this.gateway.emitMuralEvent({
      kind: 'mural',
      action: 'status_changed',
      resourceId: post.id,
      status: post.status,
      tenantId: post.tenantId,
    });

    return post;
  }

  private async getAvisoOrFail(avisoId: string, tenantId: string) {
    const aviso = await this.prisma.moradorAviso.findFirst({ where: { id: avisoId, tenantId } });
    if (!aviso) throw new NotFoundException('Aviso não encontrado');
    return aviso;
  }

  private async getMuralPostOrFail(postId: string, tenantId: string) {
    const post = await this.prisma.moradorMuralPost.findFirst({ where: { id: postId, tenantId } });
    if (!post) throw new NotFoundException('Post da comunidade não encontrado');
    return post;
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
    this.gateway.emitAvisoEvent({ kind: 'aviso', action, resourceId: aviso.id, status: aviso.status, tenantId: aviso.tenantId });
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
