import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificacaoMoradorService {
  private readonly logger = new Logger(NotificacaoMoradorService.name);

  async notificarTodosUsuarios(avisoId: string, status: string): Promise<void> {
    this.logger.log(`Push em lote agendado para aviso ${avisoId} com status ${status}`);
  }
}
