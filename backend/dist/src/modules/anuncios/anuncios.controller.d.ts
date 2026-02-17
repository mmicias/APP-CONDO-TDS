import { AnunciosService } from './anuncios.service';
export declare class AnunciosController {
    private readonly anunciosService;
    constructor(anunciosService: AnunciosService);
    create(file: Express.Multer.File, whatsapp: string, req: any): Promise<{
        id: string;
        titulo: string;
        descricao: string;
        imagemUrl: string | null;
        whatsapp: string | null;
        categoria: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        adminId: string;
    }>;
}
