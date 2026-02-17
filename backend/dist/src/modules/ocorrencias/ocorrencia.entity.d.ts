export declare enum StatusOcorrencia {
    ABERTO = "aberto",
    EM_ANDAMENTO = "em_andamento",
    RESOLVIDO = "resolvido"
}
export declare class Ocorrencia {
    id: string;
    titulo: string;
    descricao: string;
    fotoUrl?: string;
    status: StatusOcorrencia;
    moradorId: string;
    dataCriacao: Date;
    respostaAdmin?: string;
}
