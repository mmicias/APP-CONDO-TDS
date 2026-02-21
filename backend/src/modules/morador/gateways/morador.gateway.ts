import { Injectable, Logger } from '@nestjs/common';
import { Subject } from 'rxjs';

export interface MoradorAvisoEvent {
  action: 'created' | 'updated' | 'status_changed';
  avisoId: string;
  status: string;
}

@Injectable()
export class MoradorGateway {
  private readonly logger = new Logger(MoradorGateway.name);
  private readonly updates$ = new Subject<MoradorAvisoEvent>();

  emitAvisoEvent(payload: MoradorAvisoEvent): void {
    this.logger.debug(`Evento morador_aviso: ${JSON.stringify(payload)}`);
    this.updates$.next(payload);
  }

  stream() {
    return this.updates$.asObservable();
  }
}
