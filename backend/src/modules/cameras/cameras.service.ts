import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { CreateCameraDto } from './dto/create-camera.dto';
import { UpdateCameraDto } from './dto/update-camera.dto';
import { ListCamerasDto } from './dto/list-cameras.dto';
import { UpdateCameraStatusDto } from './dto/update-camera-status.dto';
import { IssueCameraStreamAccessDto } from './dto/issue-camera-stream-access.dto';
import { CameraStreamProtocolInput } from './camera.constants';

type AuthUser = {
  sub: string;
  role: string;
  tenantId: string;
};

@Injectable()
export class CamerasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async listAccessible(user: AuthUser, filters: ListCamerasDto) {
    const where = this.buildAccessibleWhere(user, filters);
    const orderBy = { [filters.sortBy || 'nome']: filters.sortOrder || 'asc' } as const;

    return this.prisma.cameraCondominio.findMany({
      where,
      orderBy,
      take: this.resolveLimit(filters.limit),
      skip: this.resolveSkip(filters.page, filters.limit),
      select: this.getCameraPublicSelect(),
    });
  }

  async findAccessibleById(id: string, user: AuthUser) {
    const camera = await this.prisma.cameraCondominio.findFirst({
      where: {
        id,
        ...this.buildAccessibleWhere(user, {}),
      },
      select: this.getCameraPublicSelect(),
    });

    if (!camera) {
      throw new NotFoundException('Câmera não encontrada ou indisponível para este perfil.');
    }

    return camera;
  }

  async create(data: CreateCameraDto, user: AuthUser) {
    const tenantId = this.resolveManagedTenantId(user, undefined);

    try {
      return await this.prisma.cameraCondominio.create({
        data: this.buildCameraMutationData(data, tenantId) as any,
        select: this.getCameraAdminSelect(),
      });
    } catch (error: any) {
      this.handleCameraConflict(error);
      throw error;
    }
  }

  async update(id: string, data: UpdateCameraDto, user: AuthUser) {
    const existing = await this.findManagedCameraOrThrow(id, user);

    try {
      return await this.prisma.cameraCondominio.update({
        where: { id: existing.id },
        data: this.buildCameraMutationData(data, existing.tenantId, true) as any,
        select: this.getCameraAdminSelect(),
      });
    } catch (error: any) {
      this.handleCameraConflict(error);
      throw error;
    }
  }

  async updateStatus(id: string, data: UpdateCameraStatusDto, user: AuthUser) {
    const existing = await this.findManagedCameraOrThrow(id, user);

    return this.prisma.cameraCondominio.update({
      where: { id: existing.id },
      data: { status: data.status },
      select: this.getCameraAdminSelect(),
    });
  }

  async issueStreamAccess(id: string, data: IssueCameraStreamAccessDto, user: AuthUser, context?: { ip?: string; userAgent?: string }) {
    const camera = await this.prisma.cameraCondominio.findFirst({
      where: {
        id,
        ...this.buildAccessibleWhere(user, {}),
      },
      select: this.getCameraAdminSelect(),
    });

    if (!camera) {
      throw new NotFoundException('Câmera não encontrada ou indisponível para este perfil.');
    }

    if (!camera.ativo || camera.status !== 'ATIVA') {
      throw new ForbiddenException('Câmera indisponível para reprodução no momento.');
    }

    const protocol = this.resolveStreamProtocol(camera.streamProtocolo, data.preferredProtocol);
    const expiresInSec = this.parseDurationToSeconds(
      this.configService.get<string>('CAMERA_STREAM_TOKEN_TTL') || '60s',
      60,
    );

    const payload = {
      typ: 'camera',
      sub: user.sub,
      role: user.role,
      tenantId: camera.tenantId,
      cameraId: camera.id,
      protocol,
    };

    const token = await this.jwtService.signAsync(payload, { expiresIn: `${expiresInSec}s` });
    const gatewayBaseUrl = this.normalizeUrl(this.configService.get<string>('CAMERA_GATEWAY_BASE_URL') || '');
    const streamUrl = gatewayBaseUrl ? this.buildStreamUrl(gatewayBaseUrl, camera.id, protocol, token) : null;
    const tokenExpiraEm = new Date(Date.now() + expiresInSec * 1000);

    await this.prisma.cameraAcessoEvento.create({
      data: {
        tenantId: camera.tenantId,
        cameraId: camera.id,
        userId: user.sub,
        role: user.role as any,
        tipoAcesso: 'STREAM_TOKEN',
        origem: 'APP_WEB',
        ip: this.truncate(context?.ip, 80),
        userAgent: this.truncate(context?.userAgent, 300),
        sucesso: true,
        detalhe: gatewayBaseUrl ? 'Token emitido com sucesso.' : 'Token emitido sem gateway configurado.',
        tokenExpiraEm,
      },
    });

    return {
      camera: this.toCameraClientModel(camera),
      access: {
        gatewayConfigured: Boolean(gatewayBaseUrl),
        protocol,
        streamUrl,
        token,
        expiresInSec,
        exibirTimestamp: camera.exibirTimestamp,
        possuiInfravermelho: camera.possuiInfravermelho,
        localDatacenter: true,
      },
    };
  }

  private buildAccessibleWhere(user: AuthUser, filters: Partial<ListCamerasDto>) {
    const normalizedRole = String(user.role || '').toUpperCase();
    const tenantId = this.resolveAccessibleTenantId(user, filters.tenantId);
    const includeInactive = Boolean(filters.includeInactive) && this.canManageCameras(normalizedRole);

    const where: Record<string, any> = {
      tenantId,
    };

    if (!includeInactive) {
      where.ativo = true;
    }

    if (filters.q) {
      where.OR = [
        { nome: { contains: filters.q, mode: 'insensitive' } },
        { cameraIdExterno: { contains: filters.q, mode: 'insensitive' } },
        { dvrNome: { contains: filters.q, mode: 'insensitive' } },
        { localInstalacao: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    if (filters.grupoAcesso) {
      where.grupoAcesso = filters.grupoAcesso;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (normalizedRole === 'MORADOR') {
      where.grupoAcesso = 'PRINCIPAL';
      where.permiteMorador = true;
      where.status = 'ATIVA';
    }

    return where;
  }

  private async findManagedCameraOrThrow(id: string, user: AuthUser) {
    const tenantId = this.resolveManagedTenantId(user, undefined);
    const camera = await this.prisma.cameraCondominio.findFirst({
      where: { id, tenantId },
      select: { id: true, tenantId: true },
    });

    if (!camera) {
      throw new NotFoundException('Câmera não encontrada.');
    }

    return camera;
  }

  private resolveManagedTenantId(user: AuthUser, tenantIdInput?: string) {
    const normalizedRole = String(user.role || '').toUpperCase();

    if (normalizedRole === 'SUPER_ADMIN') {
      const requestedTenantId = String(tenantIdInput || '').trim();
      if (!requestedTenantId) {
        throw new BadRequestException('tenantId é obrigatório para administração global de câmeras.');
      }
      return requestedTenantId;
    }

    if (!this.canManageCameras(normalizedRole)) {
      throw new ForbiddenException('Este perfil não pode administrar câmeras.');
    }

    return user.tenantId;
  }

  private resolveAccessibleTenantId(user: AuthUser, tenantIdInput?: string) {
    const normalizedRole = String(user.role || '').toUpperCase();

    if (normalizedRole === 'SUPER_ADMIN') {
      const requestedTenantId = String(tenantIdInput || '').trim();
      if (!requestedTenantId) {
        throw new BadRequestException('tenantId é obrigatório para listar câmeras da plataforma.');
      }
      return requestedTenantId;
    }

    return user.tenantId;
  }

  private canManageCameras(role: string) {
    return role === 'ADMIN' || role === 'SINDICO_PROFISSIONAL' || role === 'SUPER_ADMIN';
  }

  private buildCameraMutationData(data: Partial<CreateCameraDto>, tenantId: string, partial = false) {
    const payload: Record<string, any> = {};

    if (!partial || typeof data.cameraIdExterno === 'string') payload.cameraIdExterno = this.normalizeNullableText(data.cameraIdExterno);
    if (!partial || typeof data.nome === 'string') payload.nome = this.normalizeRequiredText(data.nome, 'Nome da câmera');
    if (!partial || typeof data.descricao === 'string') payload.descricao = this.normalizeNullableText(data.descricao);
    if (!partial || typeof data.grupoAcesso === 'string') payload.grupoAcesso = data.grupoAcesso;
    if (!partial || typeof data.status === 'string') payload.status = data.status;
    if (!partial || typeof data.integracaoTipo === 'string') payload.integracaoTipo = data.integracaoTipo;
    if (!partial || typeof data.streamProtocolo === 'string') payload.streamProtocolo = data.streamProtocolo;
    if (!partial || typeof data.dvrNome === 'string') payload.dvrNome = this.normalizeNullableText(data.dvrNome);
    if (!partial || typeof data.canalDvr === 'number') payload.canalDvr = data.canalDvr ?? null;
    if (!partial || typeof data.localInstalacao === 'string') payload.localInstalacao = this.normalizeNullableText(data.localInstalacao);
    if (!partial || typeof data.rtspHost === 'string') payload.rtspHost = this.normalizeNullableText(data.rtspHost);
    if (!partial || typeof data.rtspPort === 'number') payload.rtspPort = data.rtspPort ?? null;
    if (!partial || typeof data.rtspPath === 'string') payload.rtspPath = this.normalizeNullableText(data.rtspPath);
    if (!partial || typeof data.rtspUrl === 'string') payload.rtspUrl = this.normalizeNullableText(data.rtspUrl);
    if (!partial || typeof data.usuarioAcesso === 'string') payload.usuarioAcesso = this.normalizeNullableText(data.usuarioAcesso);
    if (!partial || typeof data.senhaAcesso === 'string') payload.senhaAcesso = this.normalizeNullableText(data.senhaAcesso);
    if (!partial || typeof data.possuiInfravermelho === 'boolean') payload.possuiInfravermelho = data.possuiInfravermelho ?? true;
    if (!partial || typeof data.exibirTimestamp === 'boolean') payload.exibirTimestamp = data.exibirTimestamp ?? true;
    if (!partial || typeof data.permiteMorador === 'boolean') payload.permiteMorador = data.permiteMorador ?? false;
    if (!partial || typeof data.ativo === 'boolean') payload.ativo = data.ativo ?? true;
    if (!partial) payload.tenantId = tenantId;

    if (payload.grupoAcesso === 'PRINCIPAL' && payload.permiteMorador == null) {
      payload.permiteMorador = true;
    }

    if (partial && !Object.keys(payload).length) {
      throw new BadRequestException('Nenhum campo válido informado para atualização.');
    }

    return payload;
  }

  private toCameraClientModel(camera: Record<string, any>) {
    const { usuarioAcesso, senhaAcesso, ...safeCamera } = camera;
    return safeCamera;
  }

  private getCameraPublicSelect() {
    return {
      id: true,
      tenantId: true,
      cameraIdExterno: true,
      nome: true,
      descricao: true,
      grupoAcesso: true,
      status: true,
      integracaoTipo: true,
      streamProtocolo: true,
      dvrNome: true,
      canalDvr: true,
      localInstalacao: true,
      possuiInfravermelho: true,
      exibirTimestamp: true,
      permiteMorador: true,
      ativo: true,
      createdAt: true,
      updatedAt: true,
    };
  }

  private getCameraAdminSelect() {
    return {
      ...this.getCameraPublicSelect(),
      rtspHost: true,
      rtspPort: true,
      rtspPath: true,
      rtspUrl: true,
    };
  }

  private handleCameraConflict(error: any) {
    if (error?.code !== 'P2002') {
      return;
    }

    const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(',') : String(error?.meta?.target || '');
    if (target.toLowerCase().includes('nome')) {
      throw new ConflictException('Já existe uma câmera com esse nome neste condomínio.');
    }
    if (target.toLowerCase().includes('cameraidexterno')) {
      throw new ConflictException('Já existe uma câmera com esse ID externo neste condomínio.');
    }
    throw new ConflictException('Já existe uma câmera com os mesmos identificadores.');
  }

  private normalizeRequiredText(value: string | undefined, label: string) {
    const normalized = String(value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${label} é obrigatório.`);
    }
    return normalized;
  }

  private normalizeNullableText(value?: string | null) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private normalizeUrl(value: string) {
    return String(value || '').trim().replace(/\/+$/, '');
  }

  private buildStreamUrl(baseUrl: string, cameraId: string, protocol: CameraStreamProtocolInput, token: string) {
    if (protocol === 'WEBRTC') {
      return `${baseUrl}/cameras/${cameraId}/webrtc?token=${encodeURIComponent(token)}`;
    }

    if (protocol === 'RTSP') {
      return `${baseUrl}/cameras/${cameraId}/rtsp?token=${encodeURIComponent(token)}`;
    }

    return `${baseUrl}/cameras/${cameraId}/index.m3u8?token=${encodeURIComponent(token)}`;
  }

  private resolveStreamProtocol(current: string, preferred?: string): CameraStreamProtocolInput {
    const value = String(preferred || current || 'HLS').toUpperCase();
    if (value === 'WEBRTC' || value === 'RTSP') {
      return value;
    }
    return 'HLS';
  }

  private parseDurationToSeconds(value: string, fallback: number) {
    const normalized = String(value || '').trim().toLowerCase();
    const match = normalized.match(/^(\d+)(s|m|h)?$/);
    if (!match) {
      return fallback;
    }

    const amount = Number(match[1]);
    const unit = match[2] || 's';
    if (unit === 'h') return amount * 3600;
    if (unit === 'm') return amount * 60;
    return amount;
  }

  private resolveLimit(limit?: number) {
    const safeLimit = Number(limit || 20);
    return safeLimit > 100 ? 100 : safeLimit;
  }

  private resolveSkip(page?: number, limit?: number) {
    const safePage = Number(page || 1);
    const safeLimit = this.resolveLimit(limit);
    return (safePage - 1) * safeLimit;
  }

  private truncate(value: string | undefined, size: number) {
    if (!value) return undefined;
    return value.length > size ? value.slice(0, size) : value;
  }
}
