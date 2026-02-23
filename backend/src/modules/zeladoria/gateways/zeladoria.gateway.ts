import { Injectable, Logger } from '@nestjs/common';
import { Subject } from 'rxjs';

@Injectable()
export class ZeladoriaGateway {
  private readonly logger = new Logger(ZeladoriaGateway.name);
  private readonly updates$ = new Subject<{ id: string; status: string }>();

  emitTarefaAtualizada(payload: { id: string; status: string }): void {
    this.logger.debug(`Evento tarefa_atualizada: ${JSON.stringify(payload)}`);
    this.updates$.next(payload);
  }

  stream() {
    return this.updates$.asObservable();
  }
}
