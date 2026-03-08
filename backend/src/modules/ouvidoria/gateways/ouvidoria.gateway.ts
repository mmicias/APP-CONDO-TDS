import { Injectable, Logger } from '@nestjs/common';
import { Subject, filter } from 'rxjs';

export type OuvidoriaRole = 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'MORADOR' | 'ZELADOR';
export type OuvidoriaEvento = 'SOLICITACAO_CRIADA' | 'SOLICITACAO_RESPONDIDA';

export interface OuvidoriaStreamEvent {
  kind: 'ouvidoria_evento';
  tenantId: string;
  targetRoles: OuvidoriaRole[];
  targetUserId?: string;
  solicitacaoId: string;
  tipo: string;
  status: string;
  evento: OuvidoriaEvento;
  timestamp: string;
}

@Injectable()
export class OuvidoriaGateway {
  private readonly logger = new Logger(OuvidoriaGateway.name);
  private readonly events$ = new Subject<OuvidoriaStreamEvent>();

  emitEvento(payload: Omit<OuvidoriaStreamEvent, 'kind'>): void {
    const event: OuvidoriaStreamEvent = {
      kind: 'ouvidoria_evento',
      ...payload,
    };
    this.logger.debug(`Evento ouvidoria: ${JSON.stringify(event)}`);
    this.events$.next(event);
  }

  stream(tenantId: string, role: string, userId: string) {
    const normalizedRole = role.toUpperCase() as OuvidoriaRole;

    return this.events$.asObservable().pipe(
      filter((event) => event.tenantId === tenantId),
      filter((event) => event.targetRoles.includes(normalizedRole)),
      filter((event) => !event.targetUserId || event.targetUserId === userId),
    );
  }
}
