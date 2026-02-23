import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificacaoService {
  private readonly logger = new Logger(NotificacaoService.name);

  async notificarAtualizacaoTarefa(tarefaId: string, status: string): Promise<void> {
    this.logger.log(`Tarefa ${tarefaId} atualizada para status ${status}`);
  }
}
