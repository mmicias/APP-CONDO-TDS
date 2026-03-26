import { Injectable } from '@nestjs/common';
import { CreateAreaDto } from './dto/create-area.dto';
import { LazerService } from '../lazer/lazer.service';

type AuthUser = {
  sub: string;
  role: string;
  tenantId: string;
};

@Injectable()
export class AreasService {
  constructor(private readonly lazerService: LazerService) {}

  async create(user: AuthUser, dto: CreateAreaDto) {
    const created = await this.lazerService.createAreaComum(user, dto);
    return this.toLegacyAreaResponse(created);
  }

  async findAll(user: AuthUser) {
    const areas = await this.lazerService.listAreasComuns(user, {
      includeInactive: this.canManageLegacyAreaAlias(user.role),
      tenantId: user.tenantId,
    });
    return areas.map((area) => this.toLegacyAreaResponse(area));
  }

  async remove(user: AuthUser, id: string) {
    const updated = await this.lazerService.updateAreaComum(user, id, { ativo: false });
    return this.toLegacyAreaResponse(updated);
  }

  private canManageLegacyAreaAlias(role: string) {
    const normalizedRole = String(role || '').trim().toUpperCase();
    return normalizedRole === 'ADMIN' || normalizedRole === 'SINDICO_PROFISSIONAL' || normalizedRole === 'SUPER_ADMIN';
  }

  private toLegacyAreaResponse(area: {
    id: string;
    tenantId: string;
    nome: string;
    tipo?: string;
    descricao?: string | null;
    localizacao?: string | null;
    horarioFuncionamento?: string | null;
    orientacoesUso?: string | null;
    capacidadeMaxima?: number | null;
    permiteReserva?: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
    ativo?: boolean;
    slug?: string;
  }) {
    return {
      id: area.id,
      tenantId: area.tenantId,
      nome: area.nome,
      tipo: area.tipo || 'OUTRA',
      descricao: area.descricao || null,
      localizacao: area.localizacao || null,
      horarioFuncionamento: area.horarioFuncionamento || null,
      orientacoesUso: area.orientacoesUso || null,
      capacidadeMaxima: area.capacidadeMaxima ?? null,
      permiteReserva: area.permiteReserva ?? area.tipo === 'RESERVAVEL',
      createdAt: area.createdAt,
      updatedAt: area.updatedAt,
      ativo: area.ativo ?? true,
      slug: area.slug,
      legacyAlias: true,
    };
  }
}
