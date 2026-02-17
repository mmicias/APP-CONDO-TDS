import { OcorrenciasService } from './ocorrencia.service';
export declare class OcorrenciasController {
    private readonly ocorrenciasService;
    constructor(ocorrenciasService: OcorrenciasService);
    create(data: any, req: any, file: Express.Multer.File): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
    findAll(req: any): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }[]>;
    updateStatus(id: string, status: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
}
