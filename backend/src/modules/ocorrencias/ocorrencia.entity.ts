export enum StatusOcorrencia {
  ABERTO = 'aberto',
  EM_ANDAMENTO = 'em_andamento',
  RESOLVIDO = 'resolvido'
}

export class Ocorrencia {
  id: string;
  titulo: string;
  descricao: string;
  fotoUrl?: string; // Caminho para a imagem na nuvem/storage
  status: StatusOcorrencia;
  moradorId: string;
  dataCriacao: Date;
  respostaAdmin?: string; // Campo para o síndico dar um feedback
}