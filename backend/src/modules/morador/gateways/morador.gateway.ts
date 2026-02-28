import { Injectable, Logger } from '@nestjs/common';
import { Subject, filter } from 'rxjs';

export interface MoradorAvisoEvent {
  action: 'created' | 'updated' | 'status_changed';
  avisoId: string;
  status: string;
  tenantId: string;
}

@Injectable()
export class MoradorGateway {
  private readonly logger = new Logger(MoradorGateway.name);
  private readonly updates$ = new Subject<MoradorAvisoEvent>();

  emitAvisoEvent(payload: MoradorAvisoEvent): void {
    this.logger.debug(`Evento morador_aviso: ${JSON.stringify(payload)}`);
    this.updates$.next(payload);
  }

  stream(tenantId: string) {
    return this.updates$.asObservable().pipe(filter((event) => event.tenantId === tenantId));
  }
}
