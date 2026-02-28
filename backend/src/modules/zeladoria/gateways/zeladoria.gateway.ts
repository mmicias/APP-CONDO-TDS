import { Injectable, Logger } from '@nestjs/common';
import { Subject, filter } from 'rxjs';

export type ZeladoriaStatus = 'CRIADA' | 'RECEBIDA' | 'TRABALHANDO' | 'FINALIZADA' | 'AVALIADA';

export type ZeladoriaTarefaAtualizadaEvent = {
  kind: 'tarefa_atualizada';
  tenantId: string;
  id: string;
  status: ZeladoriaStatus;
};

export type ZeladoriaNotificacaoEvent = {
  kind: 'notificacao';
  tenantId: string;
  targetRoles: Array<'ADMIN' | 'ZELADOR'>;
  tarefaId: string;
  status: ZeladoriaStatus;
  local?: string | null;
  evento: string;
  timestamp: string;
};

export type ZeladoriaStreamEvent = ZeladoriaTarefaAtualizadaEvent | ZeladoriaNotificacaoEvent;

@Injectable()
export class ZeladoriaGateway {
  private readonly logger = new Logger(ZeladoriaGateway.name);
  private readonly events$ = new Subject<ZeladoriaStreamEvent>();

  emitTarefaAtualizada(payload: Omit<ZeladoriaTarefaAtualizadaEvent, 'kind'>): void {
    const event: ZeladoriaTarefaAtualizadaEvent = { kind: 'tarefa_atualizada', ...payload };
    this.logger.debug(`Evento tarefa_atualizada: ${JSON.stringify(event)}`);
    this.events$.next(event);
  }

  emitNotificacao(payload: Omit<ZeladoriaNotificacaoEvent, 'kind'>): void {
    const event: ZeladoriaNotificacaoEvent = { kind: 'notificacao', ...payload };
    this.logger.debug(`Evento notificacao_zeladoria: ${JSON.stringify(event)}`);
    this.events$.next(event);
  }

  stream(tenantId: string, role: string) {
    const normalizedRole = role.toUpperCase();

    return this.events$.asObservable().pipe(
      filter((event) => event.tenantId === tenantId),
      filter((event) => {
        if (event.kind !== 'notificacao') return true;
        return event.targetRoles.includes(normalizedRole as 'ADMIN' | 'ZELADOR');
      }),
    );
  }
}
