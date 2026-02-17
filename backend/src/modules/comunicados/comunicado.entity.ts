export enum ComunicadoTipo {
  URGENTE = 'urgente',
  INFORMATIVO = 'informativo',
  MANUTENCAO = 'manutencao'
}

export class Comunicado {
  id: string;
  titulo: string;
  conteudo: string;
  tipo: ComunicadoTipo;
  dataPublicacao: Date;
  autorId: string; // ID do Admin que postou
}