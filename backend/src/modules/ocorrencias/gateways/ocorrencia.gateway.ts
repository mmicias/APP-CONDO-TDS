import { Injectable, Logger } from '@nestjs/common';
import { Subject, filter } from 'rxjs';

export type OcorrenciaRole = 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'MORADOR' | 'ZELADOR';
export type OcorrenciaEvento = 'OCORRENCIA_CRIADA' | 'OCORRENCIA_STATUS_ATUALIZADO';

export interface OcorrenciaStreamEvent {
  kind: 'ocorrencia_evento';
  tenantId: string;
  targetRoles: OcorrenciaRole[];
  targetUserId?: string;
  ocorrenciaId: string;
  titulo: string;
  status: string;
  local: string;
  evento: OcorrenciaEvento;
  timestamp: string;
}

@Injectable()
export class OcorrenciaGateway {
  private readonly logger = new Logger(OcorrenciaGateway.name);
  private readonly events$ = new Subject<OcorrenciaStreamEvent>();

  emitEvento(payload: Omit<OcorrenciaStreamEvent, 'kind'>): void {
    const event: OcorrenciaStreamEvent = {
      kind: 'ocorrencia_evento',
      ...payload,
    };

    this.logger.debug(`Evento ocorrencia: ${JSON.stringify(event)}`);
    this.events$.next(event);
  }

  stream(tenantId: string, role: string, userId: string) {
    const normalizedRole = role.toUpperCase() as OcorrenciaRole;

    return this.events$.asObservable().pipe(
      filter((event) => event.tenantId === tenantId),
      filter((event) => event.targetRoles.includes(normalizedRole)),
      filter((event) => !event.targetUserId || event.targetUserId === userId),
    );
  }
}
