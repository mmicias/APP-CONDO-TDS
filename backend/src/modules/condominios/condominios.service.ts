import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdateCondominioDto } from './dto/update-condominio.dto';
import { CreateCondominioDto } from './dto/create-condominio.dto';
import { AdminUpdateCondominioDto } from './dto/admin-update-condominio.dto';

@Injectable()
export class CondominiosService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic() {
    return this.prisma.condominio.findMany({
      where: { ativo: true },
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
      },
      orderBy: [{ nome: 'asc' }],
    });
  }

  async listAll() {
    return this.prisma.condominio.findMany({
      orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
        ativo: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async listAccessible(userId: string, role: string, activeTenantId: string) {
    const normalizedRole = String(role || '').trim().toUpperCase();

    if (normalizedRole === 'SUPER_ADMIN') {
      return this.listAll();
    }

    if (normalizedRole === 'SINDICO_PROFISSIONAL') {
      const accesses = await this.prisma.userCondominioAcesso.findMany({
        where: { userId },
        select: { tenantId: true },
      });

      const tenantIds = accesses.map((item) => item.tenantId);
      if (!tenantIds.length) {
        return [];
      }

      return this.prisma.condominio.findMany({
        where: { id: { in: tenantIds } },
        orderBy: [{ nome: 'asc' }],
        select: {
          id: true,
          slug: true,
          nome: true,
          dominio: true,
          ativo: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    return this.prisma.condominio.findMany({
      where: { id: activeTenantId },
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
        ativo: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async createGlobal(data: CreateCondominioDto) {
    try {
      return await this.prisma.condominio.create({
        data: {
          id: this.normalizeRequiredText(data.id, 'Tenant ID'),
          nome: this.normalizeRequiredText(data.nome, 'Nome do condomínio'),
          slug: this.normalizeSlug(data.slug),
          dominio: this.normalizeDomain(data.dominio),
          ativo: data.ativo ?? true,
        },
        select: {
          id: true,
          slug: true,
          nome: true,
          dominio: true,
          ativo: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error: any) {
      this.handleCondominioConflict(error);
      throw error;
    }
  }

  async getCurrent(tenantId: string) {
    const condominio = await this.prisma.condominio.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
        ativo: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!condominio) {
      throw new NotFoundException('Condomínio não encontrado.');
    }

    return condominio;
  }

  async updateCurrent(tenantId: string, data: UpdateCondominioDto) {
    const existing = await this.prisma.condominio.findUnique({
      where: { id: tenantId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Condomínio não encontrado.');
    }

    const updateData: Record<string, string | null> = {};

    if (typeof data.nome === 'string') {
      updateData.nome = this.normalizeRequiredText(data.nome, 'Nome do condomínio');
    }

    if (typeof data.slug === 'string') {
      updateData.slug = this.normalizeSlug(data.slug);
    }

    if (typeof data.dominio === 'string') {
      updateData.dominio = this.normalizeDomain(data.dominio);
    }

    if (!Object.keys(updateData).length) {
      throw new BadRequestException('Nenhum campo válido informado para atualização.');
    }

    try {
      return await this.prisma.condominio.update({
        where: { id: tenantId },
        data: updateData,
        select: {
          id: true,
          slug: true,
          nome: true,
          dominio: true,
          ativo: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error: any) {
      this.handleCondominioConflict(error);
      throw error;
    }
  }

  async updateById(id: string, data: AdminUpdateCondominioDto) {
    const existing = await this.prisma.condominio.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Condomínio não encontrado.');
    }

    const updateData: Record<string, string | boolean | null> = {};

    if (typeof data.nome === 'string') {
      updateData.nome = this.normalizeRequiredText(data.nome, 'Nome do condomínio');
    }

    if (typeof data.slug === 'string') {
      updateData.slug = this.normalizeSlug(data.slug);
    }

    if (typeof data.dominio === 'string') {
      updateData.dominio = this.normalizeDomain(data.dominio);
    }

    if (typeof data.ativo === 'boolean') {
      updateData.ativo = data.ativo;
    }

    if (!Object.keys(updateData).length) {
      throw new BadRequestException('Nenhum campo válido informado para atualização.');
    }

    try {
      return await this.prisma.condominio.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          slug: true,
          nome: true,
          dominio: true,
          ativo: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error: any) {
      this.handleCondominioConflict(error);
      throw error;
    }
  }

  async setStatus(id: string, ativo: boolean) {
    const existing = await this.prisma.condominio.findUnique({
      where: { id },
      select: { id: true, ativo: true, nome: true },
    });

    if (!existing) {
      throw new NotFoundException('Condomínio não encontrado.');
    }

    if (existing.ativo === ativo) {
      return this.prisma.condominio.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          slug: true,
          nome: true,
          dominio: true,
          ativo: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    return this.prisma.condominio.update({
      where: { id },
      data: { ativo },
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
        ativo: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  private normalizeRequiredText(value: string, label: string): string {
    const normalized = (value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${label} é obrigatório.`);
    }
    return normalized;
  }

  private normalizeSlug(value: string): string {
    return this.normalizeRequiredText(value, 'Slug').toLowerCase();
  }

  private normalizeDomain(value: string): string | null {
    const normalized = (value || '').trim().toLowerCase();
    return normalized || null;
  }

  private handleCondominioConflict(error: any) {
    if (error?.code !== 'P2002') {
      return;
    }

    const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(',') : String(error?.meta?.target || '');
    if (target.toLowerCase().includes('slug')) {
      throw new ConflictException('Slug já utilizado por outro condomínio.');
    }
    if (target.toLowerCase().includes('dominio')) {
      throw new ConflictException('Domínio já utilizado por outro condomínio.');
    }
    if (target.toLowerCase().includes('id')) {
      throw new ConflictException('Tenant ID já utilizado por outro condomínio.');
    }
    throw new ConflictException('Já existe outro condomínio com os mesmos identificadores.');
  }
}
