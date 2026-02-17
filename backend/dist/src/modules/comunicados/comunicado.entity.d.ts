export declare enum ComunicadoTipo {
    URGENTE = "urgente",
    INFORMATIVO = "informativo",
    MANUTENCAO = "manutencao"
}
export declare class Comunicado {
    id: string;
    titulo: string;
    conteudo: string;
    tipo: ComunicadoTipo;
    dataPublicacao: Date;
    autorId: string;
}
